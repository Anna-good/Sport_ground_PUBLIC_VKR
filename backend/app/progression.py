from dataclasses import replace
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from sqlalchemy import text

from app.exercises import generatorExercises
from app.programGenerator import doses, Prescription, compatible, difficultyLimit, duration


breakDays = 14
easyRpeMax = 7
hardRpeMin = 9
weightIncrease = Decimal("1.05")


def reducedDose(sets, low, high):
    if sets > 1:
        return sets - 1, low, high
    return 1, max(1, low * 3 // 4), max(1, high * 3 // 4)


def lastCompletion(db, userId, before=None):
    return db.execute(text("""
        SELECT max(completed_at) FROM workouts
        WHERE user_id=:user AND completed_at IS NOT NULL
        AND (CAST(:before AS timestamptz) IS NULL OR completed_at < :before)
    """), {"user": userId, "before": before}).scalar_one()


def reduceAfterBreak(db, userId, sessionId, startedAt):
    previous = lastCompletion(db, userId, startedAt)
    if previous is None or startedAt - previous <= timedelta(days=breakDays):
        return
    db.execute(text("""
        UPDATE session_exercises SET
            target_min=CASE WHEN sets=1 THEN GREATEST(1,target_min*3/4) ELSE target_min END,
            target_max=CASE WHEN sets=1 THEN GREATEST(1,target_max*3/4) ELSE target_max END,
            sets=GREATEST(1,sets-1)
        WHERE session_id=:id
    """), {"id": sessionId})
    updateEstimate(db, sessionId)


def updateEstimate(db, sessionId):
    db.execute(text("""
        UPDATE program_sessions SET estimated_seconds=300+COALESCE((
            SELECT sum(s.sets*s.target_max*(CASE WHEN e.unit='seconds' THEN 1 ELSE e.tempo_seconds END)
                +(s.sets-1)*s.rest_seconds)
            FROM session_exercises s JOIN exercises e ON e.id=s.exercise_id WHERE s.session_id=:id
        ),0) WHERE id=:id
    """), {"id": sessionId})


def rememberNote(db, sessionId, note):
    db.execute(text("""
        UPDATE program_sessions SET warnings=warnings||jsonb_build_array(CAST(:note AS text)) WHERE id=:id
    """), {"id": sessionId, "note": note})


def nextLoad(loadKg):
    return (Decimal(str(loadKg)) * weightIncrease).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def adaptFuture(db, workoutId, userId, completedAt, profile):
    recent = db.execute(text("""
        SELECT id,rpe FROM workouts WHERE user_id=:user AND completed_at IS NOT NULL
        ORDER BY completed_at DESC,id DESC LIMIT 2
    """), {"user": userId}).mappings().all()
    if not recent or recent[0]["id"] != workoutId:
        return
    highRpe = len(recent) == 2 and all(w["rpe"] >= hardRpeMin for w in recent)

    performed = db.execute(text("""
        SELECT DISTINCT exercise_id FROM workout_sets WHERE workout_id=:id
    """), {"id": workoutId}).scalars().all()
    exercises = {e.id: e for e in generatorExercises(db)}
    level = difficultyLimit(profile, completedAt.date())
    limit = profile["session_minutes"] * 60
    _, maxSets, *_ = doses[profile["goal"]][profile["fitness_level"] >= 3]

    for exerciseId in performed:
        evidence = db.execute(text("""
            SELECT w.id,w.rpe,sum(plan.sets) AS planned,sum(performed.count) AS done,
                bool_and(performed.reached) AS reached,sum(performed.below) AS below,
                min(performed.load_kg) AS load_kg
            FROM workouts w
            CROSS JOIN LATERAL (
                SELECT ws.position,count(*) AS count,bool_and(ws.amount>=se.target_max) AS reached,
                    count(*) FILTER (WHERE ws.amount<se.target_min) AS below,
                    CASE WHEN count(ws.load_kg)=count(*) THEN min(ws.load_kg) END AS load_kg
                FROM workout_sets ws JOIN session_exercises se
                    ON se.session_id=w.session_id AND se.position=ws.position
                WHERE ws.workout_id=w.id AND ws.exercise_id=:exercise GROUP BY ws.position
            ) performed
            JOIN session_exercises plan ON plan.session_id=w.session_id AND plan.position=performed.position
            WHERE w.user_id=:user AND w.completed_at IS NOT NULL
            GROUP BY w.id ORDER BY w.completed_at DESC,w.id DESC LIMIT 2
        """), {"exercise": exerciseId, "user": userId}).mappings().all()
        latest = evidence[0]
        raiseDose = len(evidence) == 2 and all(
            entry["reached"] and entry["done"] >= entry["planned"] and entry["rpe"] <= easyRpeMax
            for entry in evidence
        )
        lowerDose = highRpe or (latest["below"] + latest["planned"] - latest["done"]) * 2 >= latest["planned"]
        if not lowerDose and not raiseDose:
            continue

        harder = db.execute(text("SELECT harder_id FROM exercises WHERE id=:id"),
                            {"id": exerciseId}).scalar_one()
        futures = db.execute(text("""
            SELECT ps.id,ps.venue_id,ps.week,se.position,se.sets,se.target_min,se.target_max,se.rest_seconds,se.load_kg,
                ARRAY(SELECT ve.equipment_code FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code WHERE ve.venue_id=ps.venue_id AND ve.operational AND et.archived_at IS NULL) AS equipment,
                EXISTS(SELECT 1 FROM venue_equipment ve JOIN exercise_equipment ee
                       ON ee.equipment_code=ve.equipment_code AND ee.exercise_id=se.exercise_id
                       WHERE ve.venue_id=ps.venue_id AND ve.operational AND ve.adjustable_load) AS adjustable
            FROM session_exercises se JOIN program_sessions ps ON ps.id=se.session_id
            JOIN programs p ON p.id=ps.program_id
            WHERE p.user_id=:user AND p.status='active' AND se.exercise_id=:exercise
                AND ps.scheduled_on>=:day AND NOT EXISTS(SELECT 1 FROM workouts w WHERE w.session_id=ps.id)
            ORDER BY ps.scheduled_on,ps.id
        """), {"user": userId, "exercise": exerciseId, "day": completedAt.date()}).mappings().all()
        for slot in futures:
            original = Prescription(exercises[exerciseId], slot["sets"], slot["target_min"],
                                    slot["target_max"], slot["rest_seconds"])
            load = slot["load_kg"]
            if lowerDose:
                sets, low, high = reducedDose(original.sets, original.targetMin, original.targetMax)
                revised = replace(original, sets=sets, targetMin=low, targetMax=high)
                note = f"{original.exercise.name}: нагрузка снижена по итогам тренировок."
            elif slot["week"] == 4:
                continue
            elif original.sets < maxSets and original.exercise.pattern != "cardio":
                revised = replace(original, sets=original.sets + 1)
                note = f"{original.exercise.name}: добавлен подход по результатам двух занятий."
            elif slot["adjustable"] and latest["load_kg"] is not None:
                revised = original
                load = nextLoad(latest["load_kg"])
                if load > Decimal("999.99") or (slot["load_kg"] and load <= slot["load_kg"]):
                    continue
                note = f"{original.exercise.name}: отягощение увеличено на 5%."
            elif harder and harder in exercises and exercises[harder].unit == original.exercise.unit and compatible(
                exercises[harder], slot["equipment"], profile["exclusions"], level,
            ):
                revised = replace(original, exercise=exercises[harder])
                load = None
                note = f"{original.exercise.name} → {revised.exercise.name}: повышена нагрузка."
            else:
                continue

            estimate = db.execute(text("SELECT estimated_seconds FROM program_sessions WHERE id=:id"),
                                  {"id": slot["id"]}).scalar_one()
            if not lowerDose and estimate - original.seconds + revised.seconds > limit:
                continue
            db.execute(text("""
                UPDATE session_exercises SET exercise_id=:exercise,sets=:sets,target_min=:low,
                    target_max=:high,load_kg=:load WHERE session_id=:id AND position=:position
            """), {"exercise": revised.exercise.id, "sets": revised.sets, "low": revised.targetMin,
                   "high": revised.targetMax, "load": load, "id": slot["id"], "position": slot["position"]})
            updateEstimate(db, slot["id"])
            rememberNote(db, slot["id"], note)
