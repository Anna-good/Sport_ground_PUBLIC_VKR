from alembic import op

revision = "training_programs_v1"
down_revision = "street_catalog_v1"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE exercises (
            id text PRIMARY KEY,
            card jsonb NOT NULL,
            pattern text NOT NULL,
            difficulty integer NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
            unit text NOT NULL CHECK (unit IN ('reps', 'seconds')),
            tempo_seconds integer NOT NULL CHECK (tempo_seconds > 0),
            easier_id text REFERENCES exercises(id),
            harder_id text REFERENCES exercises(id)
        )
    """)
    op.execute("""
        CREATE TABLE exercise_equipment (
            exercise_id text REFERENCES exercises(id) ON DELETE CASCADE,
            equipment_code text REFERENCES equipment_types(code),
            PRIMARY KEY (exercise_id, equipment_code)
        )
    """)
    op.execute("""
        CREATE TABLE exercise_muscles (
            exercise_id text REFERENCES exercises(id) ON DELETE CASCADE,
            muscle text,
            primary_muscle boolean NOT NULL,
            PRIMARY KEY (exercise_id, muscle)
        )
    """)
    op.execute("""
        CREATE TABLE exercise_restrictions (
            exercise_id text REFERENCES exercises(id) ON DELETE CASCADE,
            restriction_id integer REFERENCES restriction_types(id),
            PRIMARY KEY (exercise_id, restriction_id)
        )
    """)
    op.execute("""
        CREATE TABLE programs (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            venue_id integer NOT NULL REFERENCES venues(id),
            start_date date NOT NULL,
            weeks integer NOT NULL DEFAULT 4 CHECK (weeks = 4),
            status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
            generator_version text NOT NULL
        )
    """)
    op.execute("CREATE UNIQUE INDEX programs_user_active_idx ON programs (user_id) WHERE status = 'active'")
    op.execute("""
        CREATE TABLE program_sessions (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            program_id integer NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
            venue_id integer NOT NULL REFERENCES venues(id),
            week integer NOT NULL CHECK (week BETWEEN 1 AND 4),
            day integer NOT NULL CHECK (day BETWEEN 1 AND 7),
            scheduled_on date NOT NULL,
            title text NOT NULL,
            estimated_seconds integer NOT NULL,
            warnings jsonb NOT NULL DEFAULT '[]',
            UNIQUE (program_id, week, day)
        )
    """)
    op.execute("""
        CREATE TABLE session_exercises (
            session_id integer REFERENCES program_sessions(id) ON DELETE CASCADE,
            position integer,
            exercise_id text NOT NULL REFERENCES exercises(id),
            sets integer NOT NULL CHECK (sets > 0),
            target_min integer NOT NULL CHECK (target_min > 0),
            target_max integer NOT NULL CHECK (target_max >= target_min),
            rest_seconds integer NOT NULL CHECK (rest_seconds >= 0),
            PRIMARY KEY (session_id, position)
        )
    """)
    op.execute("""
        CREATE TABLE workouts (
            id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            client_uuid uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
            user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            session_id integer NOT NULL UNIQUE REFERENCES program_sessions(id) ON DELETE CASCADE,
            venue_id integer NOT NULL REFERENCES venues(id),
            started_at timestamptz NOT NULL DEFAULT now(),
            completed_at timestamptz,
            rpe integer CHECK (rpe BETWEEN 1 AND 10)
        )
    """)
    op.execute("""
        CREATE TABLE workout_choices (
            workout_id integer REFERENCES workouts(id) ON DELETE CASCADE,
            position integer,
            exercise_id text NOT NULL REFERENCES exercises(id),
            PRIMARY KEY (workout_id, position)
        )
    """)
    op.execute("""
        CREATE TABLE workout_sets (
            workout_id integer REFERENCES workouts(id) ON DELETE CASCADE,
            position integer,
            set_number integer CHECK (set_number > 0),
            exercise_id text NOT NULL REFERENCES exercises(id),
            amount integer NOT NULL CHECK (amount BETWEEN 1 AND 3600),
            PRIMARY KEY (workout_id, position, set_number)
        )
    """)


def downgrade():
    for table in ("workout_sets", "workout_choices", "workouts", "session_exercises",
                  "program_sessions", "programs", "exercise_restrictions",
                  "exercise_muscles", "exercise_equipment", "exercises"):
        op.drop_table(table)
