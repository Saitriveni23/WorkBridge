from alembic import op
import sqlalchemy as sa

revision = "03_marketplace"
down_revision = "02_organization"


def upgrade():
    op.create_table("opportunities",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("owner_id", sa.Uuid(), sa.ForeignKey("profiles.id"), nullable=False),
        sa.Column("brief", sa.JSON(), nullable=False))
    op.create_index("ix_opportunities_owner_id", "opportunities", ["owner_id"])
    op.create_table("applications",
        sa.Column("opportunity_id", sa.Uuid(), sa.ForeignKey("opportunities.id"), primary_key=True),
        sa.Column("applicant_id", sa.Uuid(), sa.ForeignKey("profiles.id"), primary_key=True))
    op.create_index("ix_applications_applicant_id", "applications", ["applicant_id"])
    if op.get_context().dialect.name == "postgresql":
        for table in ("opportunities", "applications"):
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
            op.execute(f"REVOKE ALL ON {table} FROM PUBLIC")


def downgrade():
    op.drop_table("applications")
    op.drop_table("opportunities")
