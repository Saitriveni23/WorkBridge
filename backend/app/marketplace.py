from typing import Literal, Annotated
from uuid import UUID

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import database
from app.models import Application, Opportunity, Profile, UserRole
from app.profiles import Identity, Name

marketplace = APIRouter(prefix="/api/v1")
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class Deliverable(BaseModel):
    id: Name
    text: Text


class Brief(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    title: Text
    category: Literal["Part-Time & Flexible Jobs", "One-Time Tasks & Freelance Work",
                      "Startup & Company Projects", "Academic Assist"]
    description: str = Field(min_length=1, max_length=5000)
    skills: list[Name] = Field(max_length=50)
    compensation: Text
    duration: Text
    estimatedHours: int = Field(gt=0, le=10000)
    deadline: Text
    workMode: Literal["Remote", "Hybrid", "On-Site"]
    location: Text
    availableDaysNeeded: list[Name] = Field(max_length=7)
    deliverables: list[Deliverable] = Field(max_length=50)


def require_role(db, uid, *allowed):
    roles = db.scalars(select(UserRole.role).where(UserRole.user_id == uid))
    if not set(roles).intersection(allowed):
        raise HTTPException(403, "This action is unavailable for your account.")


def listing(row, owner, uid, applied=None):
    return {**row.brief, "id": row.id, "employerName": owner.organization or owner.display_name,
            "employerVerified": False, "status": "open", "paymentStatus": "pending",
            "mine": row.owner_id == uid, "applied": applied is not None, "applicationStatus": applied}


@marketplace.get("/opportunities")
def browse(uid: Identity):
    with Session(database.engine) as db:
        require_role(db, uid, "student", "contributor", "employer", "tutor", "organizer")
        applied = select(Application.status).where(
            Application.applicant_id == uid, Application.opportunity_id == Opportunity.id
        ).scalar_subquery()
        rows = db.execute(select(Opportunity, Profile, applied)
                          .join(Profile, Profile.id == Opportunity.owner_id))
        return [listing(row, owner, uid, sent) for row, owner, sent in rows]


@marketplace.post("/opportunities", status_code=201)
def publish(brief: Brief, uid: Identity):
    with Session(database.engine) as db, db.begin():
        require_role(db, uid, "employer")
        data = brief.model_dump()
        for item in data["deliverables"]:
            item["completed"] = False
        row = Opportunity(owner_id=uid, brief=data)
        db.add(row)
        db.flush()
        return listing(row, db.get(Profile, uid), uid)


@marketplace.post("/opportunities/{listing_id}/apply", status_code=201)
def apply(listing_id: UUID, uid: Identity):
    try:
        with Session(database.engine) as db, db.begin():
            require_role(db, uid, "student", "contributor")
            row = db.get(Opportunity, listing_id)
            if not row:
                raise HTTPException(404, "Listing not found.")
            if row.owner_id == uid:
                raise HTTPException(403, "You cannot apply to your own listing.")
            db.add(Application(opportunity_id=listing_id, applicant_id=uid))
    except IntegrityError:
        raise HTTPException(409, "Already applied.") from None
    return {"status": "pending"}


@marketplace.get("/employer/applications")
def applicants(uid: Identity):
    with Session(database.engine) as db:
        require_role(db, uid, "employer")
        rows = db.execute(select(Opportunity.brief, Profile.display_name, Profile.college, Application)
                          .select_from(Application)
                          .join(Opportunity, Opportunity.id == Application.opportunity_id)
                          .join(Profile, Profile.id == Application.applicant_id)
                          .where(Opportunity.owner_id == uid))
        return [dict(title=brief["title"], name=name, college=college,
                     listingId=app.opportunity_id, applicantId=app.applicant_id, status=app.status)
                for brief, name, college, app in rows]


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    status: Literal["approved", "rejected"]


@marketplace.put("/employer/applications/{listing_id}/{applicant_id}")
def decide(listing_id: UUID, applicant_id: UUID, decision: Decision, uid: Identity):
    with Session(database.engine) as db, db.begin():
        require_role(db, uid, "employer")
        owned = select(Opportunity.id).where(Opportunity.owner_id == uid)
        target = (Application.opportunity_id == listing_id,
                  Application.applicant_id == applicant_id,
                  Application.opportunity_id.in_(owned))
        result = db.execute(update(Application).where(*target, Application.status == "pending")
                            .values(status=decision.status).execution_options(synchronize_session=False))
        if not result.rowcount:
            current = db.scalar(select(Application.status).where(*target))
            if current is None:
                raise HTTPException(404, "Application not found.")
            if current != decision.status:
                raise HTTPException(409, "This application has already been reviewed.")
        return {"status": decision.status}
