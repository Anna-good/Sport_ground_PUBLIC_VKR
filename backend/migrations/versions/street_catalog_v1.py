from alembic import op

revision = "street_catalog_v1"
down_revision = "osm_catalog_v1"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE venues ADD COLUMN street text")
    op.execute("ALTER TABLE venues ADD COLUMN is_active boolean NOT NULL DEFAULT true")
    op.execute("ALTER TABLE venues ALTER COLUMN is_active SET DEFAULT false")
    op.execute("ALTER TABLE venues ADD COLUMN address_source text")
    op.execute("CREATE INDEX venues_active_street_idx ON venues (street, id) WHERE is_active")


def downgrade():
    op.execute("DROP INDEX venues_active_street_idx")
    op.drop_column("venues", "address_source")
    op.drop_column("venues", "is_active")
    op.drop_column("venues", "street")
