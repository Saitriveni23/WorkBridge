from typing import Annotated, Literal
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import database
from app.auth import authenticated_user, public_config
from app.models import Availability, Profile, Skill, UserRole, UserSkill

router = APIRouter(prefix="/api/v1")
router.get("/auth/config")(public_config)
Identity = Annotated[UUID, Depends(authenticated_user)]
Role = Literal["student", "employer", "organizer", "contributor", "tutor"]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class Slot(BaseModel):
    model_config = ConfigDict(extra="forbid")
    weekday: int = Field(ge=0, le=6)
    start_minute: int = Field(ge=0, lt=1440)
    end_minute: int = Field(gt=0, le=1440)
    timezone: Name

    @model_validator(mode="after")
    def valid_interval(self):
        if self.start_minute >= self.end_minute:
            raise ValueError("End time must follow start time")
        try:
            ZoneInfo(self.timezone)
        except ZoneInfoNotFoundError:
            raise ValueError("Unknown timezone") from None
        return self


class Account(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    display_name: Name
    bio: str = Field(default="", max_length=1000)
    college: str | None = Field(default=None, max_length=150)
    organization: str | None = Field(default=None, max_length=150)
    location: str | None = Field(default=None, max_length=150)
    weekly_capacity_hours: int = Field(ge=0, le=168)
    roles: list[Role] = Field(min_length=1, max_length=5)
    skills: list[Name] = Field(max_length=50)
    availability: list[Slot] = Field(max_length=42)

    @model_validator(mode="after")
    def validate_lists(self):
        if len(set(self.roles)) != len(self.roles):
            raise ValueError("Duplicate role")
        if len({s.casefold() for s in self.skills}) != len(self.skills):
            raise ValueError("Duplicate skill")
        if len({s.timezone for s in self.availability}) > 1:
            raise ValueError("Use one timezone")
        ends = {}
        for slot in sorted(self.availability, key=lambda s: s.start_minute):
            if slot.start_minute < ends.get(slot.weekday, 0):
                raise ValueError("Availability overlaps")
            ends[slot.weekday] = slot.end_minute
        return self


@router.get("/me")
def get_account(uid: Identity) -> Account | None:
    with Session(database.engine) as db:
        profile = db.get(Profile, uid)
        if profile is None:
            return None
        return Account(
            **{k: getattr(profile, k) for k in Account.model_fields if hasattr(Profile, k)},
            roles=list(db.scalars(select(UserRole.role).filter_by(user_id=uid).order_by(UserRole.role))),
            skills=list(db.scalars(select(Skill.name).join(UserSkill).where(
                UserSkill.user_id == uid).order_by(Skill.name))),
            availability=[Slot.model_validate(row, from_attributes=True) for row in db.scalars(
                select(Availability).filter_by(user_id=uid).order_by(Availability.weekday, Availability.start_minute)
            )],
        )


@router.put("/me")
def save_account(account: Account, uid: Identity) -> Account:
    try:
        with Session(database.engine) as db, db.begin():
            existing = db.get(Profile, uid, with_for_update=True)
            if existing and ("employer" in account.roles) != bool(db.get(UserRole, (uid, "employer"))):
                raise HTTPException(403, "Employer access cannot be changed in profile settings.")
            db.merge(Profile(id=uid, **account.model_dump(exclude={"roles", "skills", "availability"})))
            db.flush()
            for model in (UserRole, UserSkill, Availability):
                db.execute(delete(model).where(model.user_id == uid))
            db.add_all(UserRole(user_id=uid, role=r) for r in account.roles)
            db.add_all(Availability(user_id=uid, **s.model_dump()) for s in account.availability)
            for name in sorted(account.skills):
                skill = db.scalar(select(Skill).filter_by(name=name))
                if skill is None:
                    skill = Skill(name=name)
                    db.add(skill)
                    db.flush()
                db.add(UserSkill(user_id=uid, skill_id=skill.id))
    except IntegrityError:
        raise HTTPException(409, "Conflicting profile update. Please retry.") from None
    return account
