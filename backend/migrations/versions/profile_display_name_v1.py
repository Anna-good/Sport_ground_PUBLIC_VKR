from alembic import op
import sqlalchemy as sa

revision = "profile_display_name_v1"
down_revision = "moderation_v1"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("user_profiles", sa.Column("display_name", sa.String(30), nullable=True))


def downgrade():
    op.drop_column("user_profiles", "display_name")
