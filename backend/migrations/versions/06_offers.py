from alembic import op
import sqlalchemy as sa

revision = "06_offers"
down_revision = "05_work"


def upgrade():
    op.create_table("offers",
        sa.Column("id",sa.String(64),primary_key=True),
        sa.Column("owner",sa.Uuid(),sa.ForeignKey("profiles.id"),nullable=False),
        sa.Column("details",sa.JSON(),nullable=False))
    op.create_table("offer_requests",
        sa.Column("id",sa.Uuid(),primary_key=True),
        sa.Column("offer",sa.String(64),nullable=False),
        sa.Column("sender",sa.Uuid(),sa.ForeignKey("profiles.id"),nullable=False,index=True),
        sa.Column("recipient",sa.Uuid(),sa.ForeignKey("profiles.id"),index=True),
        sa.Column("message",sa.String(),nullable=False),
        sa.Column("preferred",sa.String(),nullable=False),
        sa.Column("status",sa.String(20),nullable=False),
        sa.Column("active_key",sa.String(110),unique=True))
    if op.get_context().dialect.name=="postgresql":
        for table in ("offers","offer_requests"):
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
            op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")


def downgrade():
    op.drop_table("offer_requests")
    op.drop_table("offers")
