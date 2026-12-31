from alembic import op
import sqlalchemy as sa

revision = "04_decisions"
down_revision = "03_marketplace"


def upgrade():
    op.add_column("applications", sa.Column(
        "status", sa.String(12), sa.CheckConstraint("status IN ('pending','approved','rejected')"),
        nullable=False, server_default="pending"
    ))


def downgrade():
    op.drop_column("applications", "status")
