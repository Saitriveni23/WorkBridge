from uuid import UUID, uuid4

from sqlalchemy import JSON, CheckConstraint, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class Profile(Base):
    __tablename__ = "profiles"
    __table_args__ = (CheckConstraint("weekly_capacity_hours BETWEEN 0 AND 168"),)

    # Supabase Auth user ID supplied by the backend after authentication.
    id: Mapped[UUID] = mapped_column(primary_key=True)
    display_name: Mapped[str] = mapped_column(String(100))
    bio: Mapped[str] = mapped_column(default="")
    location: Mapped[str | None]
    organization: Mapped[str | None] = mapped_column(String(150))
    college: Mapped[str | None]
    weekly_capacity_hours: Mapped[int] = mapped_column(default=0)


class UserRole(Base):
    __tablename__ = "user_roles"
    __table_args__ = (
        CheckConstraint("role IN ('student','contributor','employer','organizer','tutor')"),
    )

    user_id: Mapped[UUID] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True)
    role: Mapped[str] = mapped_column(String(24), primary_key=True)


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    name: Mapped[str] = mapped_column(String(100), unique=True)


class UserSkill(Base):
    __tablename__ = "user_skills"

    user_id: Mapped[UUID] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"), primary_key=True)
    skill_id: Mapped[UUID] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True)


class Availability(Base):
    __tablename__ = "availability"
    __table_args__ = (
        CheckConstraint("weekday BETWEEN 0 AND 6"),
        CheckConstraint("start_minute >= 0 AND start_minute < end_minute AND end_minute <= 1440"),
        UniqueConstraint("user_id", "weekday", "start_minute"),
    )

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("profiles.id", ondelete="CASCADE"))
    weekday: Mapped[int]
    start_minute: Mapped[int]
    end_minute: Mapped[int]
    timezone: Mapped[str] = mapped_column(String(64))



class Opportunity(Base):
    __tablename__ = "opportunities"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    owner_id: Mapped[UUID] = mapped_column(ForeignKey("profiles.id"), index=True)
    brief: Mapped[dict] = mapped_column(JSON)


class Application(Base):
    __tablename__ = "applications"

    opportunity_id: Mapped[UUID] = mapped_column(ForeignKey("opportunities.id"), primary_key=True)
    applicant_id: Mapped[UUID] = mapped_column(ForeignKey("profiles.id"), primary_key=True, index=True)
    status: Mapped[str] = mapped_column(
        String(12), CheckConstraint("status IN ('pending','approved','rejected')"),
        nullable=False, server_default="pending"
    )
    stage: Mapped[str] = mapped_column(String(24), server_default="agreement")
    history: Mapped[list] = mapped_column(JSON, server_default="[]")


class Booking(Base):
    __tablename__ = "bookings"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    learner: Mapped[UUID] = mapped_column(ForeignKey("profiles.id"))
    tutor: Mapped[str] = mapped_column(String(32))
    slot: Mapped[str] = mapped_column(String(32))
    reservation: Mapped[str | None] = mapped_column(String(80), unique=True)
    status: Mapped[str] = mapped_column(String(20))


class CommunityEvent(Base):
    __tablename__ = "community_events"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    organizer: Mapped[UUID] = mapped_column(ForeignKey("profiles.id"))
    title: Mapped[str] = mapped_column(String(100))
    day: Mapped[str] = mapped_column(String(10))
    venue: Mapped[str] = mapped_column(String(100))


class Registration(Base):
    __tablename__ = "registrations"
    event_id: Mapped[UUID] = mapped_column(ForeignKey("community_events.id"), primary_key=True)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("profiles.id"), primary_key=True)


class Offer(Base):
    __tablename__ = "offers"
    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: str(uuid4()))
    owner: Mapped[UUID] = mapped_column(ForeignKey("profiles.id"))
    details: Mapped[dict] = mapped_column(JSON)


class OfferRequest(Base):
    __tablename__ = "offer_requests"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    offer: Mapped[str] = mapped_column(String(64))
    sender: Mapped[UUID] = mapped_column(ForeignKey("profiles.id"), index=True)
    recipient: Mapped[UUID | None] = mapped_column(ForeignKey("profiles.id"), index=True)
    message: Mapped[str]
    preferred: Mapped[str]
    status: Mapped[str] = mapped_column(String(20))
    active_key: Mapped[str | None] = mapped_column(String(110), unique=True)
