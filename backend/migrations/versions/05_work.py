from alembic import op
import sqlalchemy as sa

revision = "05_work"
down_revision = "04_decisions"


def upgrade():
    op.add_column("applications", sa.Column("stage", sa.String(24), nullable=False, server_default="agreement"))
    op.add_column("applications", sa.Column("history", sa.JSON(), nullable=False, server_default="[]"))
    op.create_table("bookings",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("learner", sa.Uuid(), sa.ForeignKey("profiles.id"), nullable=False),
        sa.Column("tutor", sa.String(32), nullable=False),
        sa.Column("slot", sa.String(32), nullable=False),
        sa.Column("reservation", sa.String(80), unique=True),
        sa.Column("status", sa.String(20), nullable=False))
    op.create_table("community_events",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("organizer", sa.Uuid(), sa.ForeignKey("profiles.id"), nullable=False),
        sa.Column("title", sa.String(100), nullable=False),
        sa.Column("day", sa.String(10), nullable=False),
        sa.Column("venue", sa.String(100), nullable=False))
    op.create_table("registrations",
        sa.Column("event_id", sa.Uuid(), sa.ForeignKey("community_events.id"), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("profiles.id"), primary_key=True))
    if op.get_context().dialect.name == "postgresql":
        for table in ("bookings", "community_events", "registrations"):
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
            op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")


def downgrade():
    for name in ("registrations", "community_events", "bookings"):
        op.drop_table(name)
    op.drop_column("applications", "history")
    op.drop_column("applications", "stage")
