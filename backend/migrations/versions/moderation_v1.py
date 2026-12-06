from alembic import op

revision = "moderation_v1"
down_revision = "workout_sync_v1"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE exercises ADD COLUMN archived_at timestamptz")
    op.execute("ALTER TABLE equipment_types ADD COLUMN archived_at timestamptz")
    op.execute("ALTER TABLE venues ADD COLUMN archived_at timestamptz")
    op.execute("ALTER TABLE venue_equipment ADD COLUMN operational boolean NOT NULL DEFAULT true")
    op.execute("""
        CREATE TABLE venue_reports (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            venue_id integer NOT NULL REFERENCES venues(id),
            user_id integer REFERENCES users(id) ON DELETE SET NULL,
            equipment_code text NOT NULL REFERENCES equipment_types(code),
            kind text NOT NULL CHECK (kind IN ('broken','removed','added')),
            comment text NOT NULL DEFAULT '',
            status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
            created_at timestamptz NOT NULL DEFAULT now(),
            moderated_at timestamptz,
            moderator_id integer REFERENCES users(id) ON DELETE SET NULL,
            decision_note text
        )
    """)
    op.execute("CREATE INDEX venue_reports_status_idx ON venue_reports(status, created_at DESC, id DESC)")
    op.execute("""
        CREATE TABLE admin_audit (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            actor_id integer REFERENCES users(id) ON DELETE SET NULL,
            action text NOT NULL,
            entity text NOT NULL,
            entity_id text NOT NULL,
            details jsonb NOT NULL DEFAULT '{}',
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)


def downgrade():
    op.drop_table("admin_audit")
    op.drop_table("venue_reports")
    op.drop_column("venue_equipment", "operational")
    for table in ("venues", "equipment_types", "exercises"):
        op.drop_column(table, "archived_at")
