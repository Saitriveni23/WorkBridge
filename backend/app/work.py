from datetime import date, datetime, timedelta, timezone
from typing import Literal
from uuid import UUID
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select, or_, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, aliased

from app import database
from app.models import Application, Opportunity, Profile, Booking, CommunityEvent, Registration
from app.marketplace import require_role
from app.profiles import Identity, Name

router = APIRouter(prefix="/api/v1")
IST = ZoneInfo("Asia/Kolkata")


class Action(BaseModel):
    action: Literal["accept", "submit", "revise", "complete", "message", "dispute", "resolve"]
    note: str = Field(default="", max_length=4000)


@router.get("/work")
def assignments(uid: Identity):
    worker = aliased(Profile)
    with Session(database.engine) as db:
        rows = db.execute(select(Application, Opportunity, Profile, worker)
            .select_from(Application).join(Opportunity, Opportunity.id == Application.opportunity_id)
            .join(Profile, Profile.id == Opportunity.owner_id).join(worker, worker.id == Application.applicant_id)
            .where(Application.status == "approved", or_(Opportunity.owner_id == uid, worker.id == uid)))
        return [dict(listingId=o.id, applicantId=a.applicant_id, employer=o.owner_id == uid,
                     employerName=owner.organization or owner.display_name, worker=person.display_name,
                     brief=o.brief, stage=a.stage, history=a.history) for a,o,owner,person in rows]


@router.post("/work/{listing_id}/{worker_id}")
def progress(listing_id: UUID, worker_id: UUID, body: Action, uid: Identity):
    stages = {"accept": (["agreement"], "active"), "submit": (["active","revision"], "submitted"),
              "revise": (["submitted"], "revision"), "complete": (["submitted"], "completed")}
    note = body.note.strip()
    if body.action != "accept" and not note:
        raise HTTPException(422, "Enter a submission or feedback.")
    with Session(database.engine) as db, db.begin():
        listing = db.get(Opportunity, listing_id)
        if not listing or uid not in (worker_id, listing.owner_id):
            raise HTTPException(403, "Action unavailable.")
        actor = "worker" if uid == worker_id else "employer"
        if body.action in stages:
            required = "worker" if body.action in {"accept","submit"} else "employer"
            if actor != required:
                raise HTTPException(403, "Action unavailable.")
        job = db.get(Application, (listing_id,worker_id), with_for_update=True)
        if not job or job.status != "approved" or job.stage == "completed":
            raise HTTPException(409, "Work status changed. Refresh to continue.")
        last = next((e for e in reversed(job.history) if e["action"] in {"dispute","resolve"}), None)
        paused = last and last["action"] == "dispute"
        target = job.stage
        if body.action == "resolve":
            if not paused or last["actor"] != actor:
                raise HTTPException(403, "Only the person who raised this dispute can close it.")
        elif paused and body.action != "message":
            raise HTTPException(409, "Resolve the open dispute first.")
        elif body.action in stages:
            expected, target = stages[body.action]
            if job.stage not in expected:
                raise HTTPException(409, "Work status changed. Refresh to continue.")
        entry = dict(action=body.action, actor=actor, note=note, at=datetime.now(timezone.utc).isoformat())
        job.history = [*job.history, entry]
        job.stage = target
        return {"stage":target}


# Weekly starts in India time. Slots are reserved atomically by tutor and start.
SCHEDULE = {"isha":([1,3],18), "kabir":([5],11), "tara":([0,2],19),
            "dev":([6],16), "anika":([4],17), "neel":([2],18),
            "sana":([5],14), "arjun":([6],10)}



def starts(tutor):
    if tutor not in SCHEDULE:
        raise HTTPException(404, "Unknown tutor.")
    days, hour = SCHEDULE[tutor]
    now = datetime.now(IST)
    start = now.replace(hour=hour, minute=0, second=0, microsecond=0)
    return [slot.isoformat() for i in range(43)
            if (slot := start + timedelta(days=i)) > now and slot.weekday() in days]


@router.get("/tutors/{tutor}/slots")
def slots(tutor:str):
    options = starts(tutor)
    with Session(database.engine) as db:
        taken = set(db.scalars(select(Booking.slot).where(Booking.tutor==tutor, Booking.reservation.is_not(None))))
        return [s for s in options if s not in taken][:6]


class BookingInput(BaseModel):
    slot: str


@router.post("/tutors/{tutor}/book", status_code=201)
def book(tutor:str, body:BookingInput, uid:Identity, request:Request):
    reviewer = getattr(request.app.state, "demo_tutor", None)
    if uid == reviewer:
        raise HTTPException(403, "Use a learner account to book.")
    if body.slot not in starts(tutor):
        raise HTTPException(422, "Pick an upcoming session.")
    try:
        with Session(database.engine) as db, db.begin():
            require_role(db,uid,"student","contributor","employer","organizer","tutor")
            booking = Booking(learner=uid,tutor=tutor,slot=body.slot,reservation=tutor+body.slot,
                              status="requested" if reviewer else "confirmed")
            db.add(booking)
            db.flush()
            return dict(id=booking.id,status=booking.status)
    except IntegrityError:
        raise HTTPException(409, "This session has already been reserved.") from None


@router.get("/bookings")
def bookings(uid:Identity, request:Request):
    reviewing = getattr(request.app.state,"demo_tutor",None)==uid
    query = select(Booking,Profile.display_name).join(Profile,Profile.id==Booking.learner)
    if not reviewing:
        query = query.where(Booking.learner==uid)
    with Session(database.engine) as db:
        return [dict(id=b.id, tutor=b.tutor, slot=b.slot, learner=name, status=b.status, reviewing=reviewing)
                for b,name in db.execute(query.order_by(Booking.slot))]


class Reply(BaseModel):
    status: Literal["confirmed","declined","cancelled"]


@router.put("/bookings/{booking_id}")
def reply(booking_id:UUID, body:Reply, uid:Identity, request:Request):
    check = [Booking.id==booking_id,Booking.slot>datetime.now(IST).isoformat()]
    if body.status=="cancelled":
        check.extend([Booking.learner==uid, Booking.status.in_(["requested","confirmed"])])
    elif getattr(request.app.state,"demo_tutor",None)==uid:
        check.append(Booking.status=="requested")
    else:
        raise HTTPException(403,"Tutor access required.")
    values = {"status":body.status}
    if body.status!="confirmed":
        values["reservation"]=None
    with Session(database.engine) as db, db.begin():
        if not db.execute(update(Booking).where(*check).values(**values)).rowcount:
            raise HTTPException(409,"Session unavailable.")
    return {"status":body.status}


class EventInput(BaseModel):
    title: Name
    day: date
    venue: Name


@router.post("/events",status_code=201)
def post_event(body:EventInput,uid:Identity):
    with Session(database.engine) as db, db.begin():
        require_role(db,uid,"organizer")
        if body.day < datetime.now(IST).date():
            raise HTTPException(422,"Choose a future date.")
        event=CommunityEvent(organizer=uid,title=body.title,day=body.day.isoformat(),venue=body.venue)
        db.add(event)
        db.flush()
        return {"id":event.id}


@router.get("/events")
def upcoming(uid:Identity):
    with Session(database.engine) as db:
        require_role(db,uid,"student","contributor","tutor","organizer","employer")
        rows = db.execute(select(CommunityEvent,Profile).join(Profile,Profile.id==CommunityEvent.organizer)
                          .where(CommunityEvent.day>=datetime.now(IST).date().isoformat()).order_by(CommunityEvent.day))
        events=[]
        for e,owner in rows:
            mine = uid==e.organizer
            names=list(db.scalars(select(Profile.display_name).join(Registration,Registration.user_id==Profile.id)
                                  .where(Registration.event_id==e.id))) if mine else []
            events.append(dict(id=e.id,title=e.title,day=e.day,venue=e.venue,mine=mine,attendees=names,
                               organizer=owner.organization or owner.display_name,
                               registered=bool(db.get(Registration,(e.id,uid)))))
        return events


@router.put("/events/{event_id}")
def register(event_id:UUID,uid:Identity):
    with Session(database.engine) as db, db.begin():
        require_role(db,uid,"student","contributor","tutor","organizer","employer")
        event=db.get(CommunityEvent,event_id,with_for_update=True)
        if not event or event.organizer==uid or event.day<datetime.now(IST).date().isoformat():
            raise HTTPException(409,"Registration unavailable.")
        row=db.get(Registration,(event_id,uid))
        if row:
            db.delete(row)
        else:
            db.add(Registration(event_id=event_id,user_id=uid))
        return {"registered":not row}
