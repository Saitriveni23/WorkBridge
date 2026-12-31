import json
from pathlib import Path
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, model_validator
from sqlalchemy import select, or_
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app import database
from app.models import Offer, OfferRequest, Profile
from app.profiles import Identity, Name
from app.marketplace import require_role

router = APIRouter(prefix="/api/v1")
samples = {s["id"]:s for s in json.loads(Path(__file__).with_name("catalog.json").read_text(encoding="utf8"))}


class NewOffer(BaseModel):
    model_config = ConfigDict(extra="forbid",str_strip_whitespace=True)
    kind: Literal["service","volunteer","gig"]
    title: Name
    description: str = Field(min_length=1,max_length=2500)
    requirements: str = Field(min_length=1,max_length=800)
    price: Name
    schedule: Name
    skills: list[Name] = Field(max_length=12)
    category: Literal["Part-Time & Flexible Jobs","One-Time Tasks & Freelance Work",
                      "Startup & Company Projects","Academic Assist"] | None = None
    role: Name | None = None
    venue: Name | None = None
    duration: Name | None = None
    paid: bool | None = None

    @model_validator(mode="after")
    def validate_offer(self):
        if self.kind=="volunteer":
            if self.paid is None or not (self.role and self.venue and self.duration):
                raise ValueError("Missing shift details.")
            if not self.paid:
                self.price="Unpaid"
        elif not self.category:
            raise ValueError("Category required.")
        return self


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid",str_strip_whitespace=True)
    message: str = Field(min_length=1,max_length=1500)
    preferred: Name


class Reply(BaseModel):
    status: Literal["accepted","declined","cancelled","completed"]


def lookup(db, request, key):
    if key in samples:
        sample = samples[key]
        return sample, getattr(request.app.state,"sample_owners",{}).get(sample["kind"])
    offer=db.get(Offer,key)
    if not offer:
        raise HTTPException(404,"Listing not found.")
    return offer.details,offer.owner


@router.post("/offers",status_code=201)
def post_offer(body:NewOffer,uid:Identity):
    with Session(database.engine) as db, db.begin():
        roles={"volunteer":["organizer"],"service":["student","contributor","tutor"],"gig":["employer","organizer"]}
        require_role(db,uid,*roles[body.kind])
        profile=db.get(Profile,uid)
        name=profile.display_name if body.kind=="service" else profile.organization or profile.display_name
        row=Offer(owner=uid,details={**body.model_dump(exclude_none=True),"host":name})
        db.add(row)
        db.flush()
        return {"id":row.id}


@router.get("/offers")
def catalog(request:Request,uid:Identity):
    with Session(database.engine) as db:
        require_role(db,uid,"employer","student","organizer","contributor","tutor")
        items=[dict(**o.details,id=o.id,mine=o.owner==uid) for o in db.scalars(select(Offer))]
        owners=getattr(request.app.state,"sample_owners",{})
        items.extend(dict(**s,sample=True,mine=owners.get(s["kind"])==uid) for s in samples.values())
        rows=db.execute(select(OfferRequest,Profile.display_name)
            .join(Profile,Profile.id==OfferRequest.sender)
            .where(or_(OfferRequest.sender==uid,OfferRequest.recipient==uid)))
        activity=[dict(id=r.id,offer=r.offer,incoming=r.recipient==uid,name=name,message=r.message,
                       preferred=r.preferred,status=r.status) for r,name in rows]
        return dict(items=items,activity=activity)


@router.post("/offers/{key}/requests",status_code=201)
def submit(key:str,body:Submission,request:Request,uid:Identity):
    try:
        with Session(database.engine) as db, db.begin():
            listing,owner=lookup(db,request,key)
            if owner==uid:
                raise HTTPException(403,"You manage this listing.")
            if listing["kind"]=="service":
                require_role(db,uid,"employer","student","organizer","contributor","tutor")
            else:
                require_role(db,uid,"student","contributor")
            row=OfferRequest(offer=key,sender=uid,recipient=owner,message=body.message,
                preferred=body.preferred,status="pending" if owner else "accepted",active_key=f"{uid}:{key}")
            db.add(row)
            db.flush()
            return {"id":row.id,"status":row.status}
    except IntegrityError:
        raise HTTPException(409,"You already have an active request for this listing.") from None


@router.put("/offer-requests/{key}")
def decide(key:UUID,body:Reply,uid:Identity):
    with Session(database.engine) as db,db.begin():
        row=db.get(OfferRequest,key,with_for_update=True)
        if not row or uid not in (row.sender,row.recipient):
            raise HTTPException(404,"Request not found.")
        if (body.status=="cancelled") != (uid==row.sender):
            raise HTTPException(403,"Action unavailable.")
        allowed={"pending":{"accepted","declined","cancelled"},"accepted":{"completed","cancelled"}}
        if body.status not in allowed.get(row.status,set()):
            raise HTTPException(409,"Request status changed. Refresh and retry.")
        row.status=body.status
        if row.status in ("declined","cancelled","completed"):
            row.active_key=None
        return {"status":row.status}
