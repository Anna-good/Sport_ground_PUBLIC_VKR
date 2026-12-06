from fastapi import APIRouter, HTTPException, Request
from sqlalchemy import text

from app.db import engine
from app.programGenerator import Exercise
from app.sessionAuth import getCurrentUser

router = APIRouter(prefix="/api/exercises", tags=["Упражнения"])


def generatorExercises(db):
    rows = db.execute(text("""
        SELECT e.id, e.card->>'name' AS name, e.pattern, e.unit, e.difficulty, e.tempo_seconds AS "tempoSeconds", e.easier_id AS "easierId", e.archived_at IS NULL AS active,
            ARRAY(SELECT equipment_code FROM exercise_equipment WHERE exercise_id=e.id) AS equipment,
            ARRAY(SELECT rt.code FROM exercise_restrictions er JOIN restriction_types rt ON rt.id=er.restriction_id
                  WHERE er.exercise_id=e.id) AS restrictions,
            ARRAY(SELECT lower(muscle) FROM exercise_muscles WHERE exercise_id=e.id AND primary_muscle) AS muscles
        FROM exercises e ORDER BY e.id
    """)).mappings()
    return [Exercise(**{**row, **{k: frozenset(row[k]) for k in ("equipment", "restrictions", "muscles")}}) for row in rows]


publicExercise = """
    SELECT e.card || jsonb_build_object(
        'pattern',e.pattern,'tempo_seconds',e.tempo_seconds,'easier_id',e.easier_id,'harder_id',e.harder_id,
        'equipment', COALESCE((SELECT string_agg(et.name, ', ' ORDER BY et.name)
            FROM exercise_equipment ee JOIN equipment_types et ON et.code=ee.equipment_code
            WHERE ee.exercise_id=e.id), e.card->>'equipment'),
        'equipment_codes', ARRAY(SELECT equipment_code FROM exercise_equipment WHERE exercise_id=e.id),
        'restriction_codes', ARRAY(SELECT rt.code FROM exercise_restrictions er
            JOIN restriction_types rt ON rt.id=er.restriction_id WHERE er.exercise_id=e.id))
    FROM exercises e
"""


@router.get("", name="list_exercises")
def listExercises():
    with engine.connect() as db:
        return list(db.execute(text(publicExercise + " WHERE e.archived_at IS NULL ORDER BY e.card->>'name', e.id")).scalars())


@router.get("/{exercise_id}", name="get_exercise")
def getExercise(exercise_id: str, request: Request):
    with engine.connect() as db:
        exercise = db.execute(text(publicExercise + " WHERE e.id=:id"),
                              {"id": exercise_id}).scalar_one_or_none()
        if exercise is not None and db.execute(text(
            "SELECT archived_at IS NOT NULL FROM exercises WHERE id=:id"
        ), {"id": exercise_id}).scalar_one():
            try:
                user = getCurrentUser(request)
            except HTTPException:
                user = None
            if not user or not db.execute(text("""
                SELECT EXISTS(
                    SELECT 1 FROM session_exercises se JOIN program_sessions ps ON ps.id=se.session_id
                    JOIN programs p ON p.id=ps.program_id WHERE p.user_id=:user AND se.exercise_id=:id
                    UNION ALL
                    SELECT 1 FROM workout_choices wc JOIN workouts w ON w.id=wc.workout_id
                    WHERE w.user_id=:user AND wc.exercise_id=:id
                )
            """), {"user": user.id, "id": exercise_id}).scalar_one():
                exercise = None
    if exercise is None:
        raise HTTPException(404, "Упражнение не найдено.")
    return exercise
