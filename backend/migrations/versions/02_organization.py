"""Add an organization name for organizers and employers."""
import sqlalchemy as sa
from alembic import op

revision = "02_organization"
down_revision = "da50c81fbf36"


def upgrade():
    op.add_column("profiles", sa.Column("organization", sa.String(150), nullable=True))


def downgrade():
    op.drop_column("profiles", "organization")
