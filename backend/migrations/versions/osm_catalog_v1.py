from alembic import op

revision = "osm_catalog_v1"
down_revision = "6d9d2479d240"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE venues (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            source_id text UNIQUE NOT NULL,
            name text NOT NULL,
            address text,
            location geography(Point, 4326) NOT NULL,
            status text NOT NULL DEFAULT 'unverified'
                CHECK (status IN ('unverified', 'verified')),
            verified_at timestamptz,
            verified_source text
        )
    """)
    op.execute("CREATE INDEX venues_location_gix ON venues USING gist (location)")
    op.execute("""
        CREATE TABLE equipment_types (
            code text PRIMARY KEY,
            name text NOT NULL
        )
    """)
    op.execute("""
        CREATE TABLE venue_equipment (
            venue_id integer REFERENCES venues(id) ON DELETE CASCADE,
            equipment_code text REFERENCES equipment_types(code),
            quantity integer CHECK (quantity > 0),
            PRIMARY KEY (venue_id, equipment_code)
        )
    """)
    op.execute("""
        INSERT INTO equipment_types (code, name) VALUES
            ('pull_up_bar', 'Турник'),
            ('parallel_bars', 'Брусья'),
            ('lat_pulldown', 'Тяга сверху')
    """)


def downgrade():
    op.drop_table("venue_equipment")
    op.drop_table("equipment_types")
    op.drop_table("venues")
