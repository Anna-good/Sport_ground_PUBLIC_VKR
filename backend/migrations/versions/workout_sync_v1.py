from alembic import op

revision = "workout_sync_v1"
down_revision = "training_programs_v1"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE workouts ADD COLUMN offline_revision integer NOT NULL DEFAULT 0 CHECK (offline_revision >= 0)")
    op.execute("ALTER TABLE venue_equipment ADD COLUMN adjustable_load boolean NOT NULL DEFAULT false")
    op.execute("ALTER TABLE session_exercises ADD COLUMN load_kg numeric(6,2) CHECK (load_kg > 0)")
    op.execute("ALTER TABLE workout_sets ADD COLUMN load_kg numeric(6,2) CHECK (load_kg > 0)")
    op.execute("CREATE INDEX workouts_user_completed_idx ON workouts (user_id, completed_at DESC) WHERE completed_at IS NOT NULL")


def downgrade():
    op.drop_index("workouts_user_completed_idx", table_name="workouts")
    for table, column in (
        ("workout_sets", "load_kg"), ("session_exercises", "load_kg"),
        ("venue_equipment", "adjustable_load"), ("workouts", "offline_revision"),
    ):
        op.drop_column(table, column)
