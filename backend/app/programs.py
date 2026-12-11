import json
from dataclasses import replace
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.calendarDate import ClientDate
from app.db import engine
from app.exercises import generatorExercises
from app.programGenerator import (
    patternsConstant, Prescription, buildProgram, compatible, difficultyLimit, duration, fitDuration, rankCandidates,
)
from app.progression import adaptFuture, lastCompletion, reduceAfterBreak
from app.sessionAuth import CurrentUser, requireAllowedOrigin


router = APIRouter(prefix="/api/programs", tags=["Программа тренировок"])
protect = [Depends(requireAllowedOrigin)]


class VenueInput(BaseModel):
    venue_id: Annotated[int, Field(strict=True, gt=0)]


class WorkoutSetInput(BaseModel):
    position: Annotated[int, Field(strict=True, gt=0)]
    set_number: Annotated[int, Field(strict=True, gt=0)]
    amount: Annotated[int, Field(strict=True, ge=1, le=3600)]


class OfflineSet(WorkoutSetInput):
    exercise_id: str
    load_kg: Decimal | None = Field(default=None, gt=0, le=999.99, decimal_places=2)


class WorkoutSync(BaseModel):
    user_id: int
    venue_id: int
    client_uuid: UUID
    revision: Annotated[int, Field(ge=1, le=2_147_483_647)]
    started_at: datetime
    completed_at: datetime | None = None
    rpe: Annotated[int, Field(ge=1, le=10)] | None = None
    choices: dict[int, str] = Field(max_length=20)
    sets: list[OfflineSet] = Field(max_length=100)


class SwapInput(BaseModel):
    position: Annotated[int, Field(strict=True, gt=0)]
    exercise_id: str


class FinishInput(BaseModel):
    rpe: Annotated[int, Field(strict=True, ge=1, le=10)]


def row(db, sql, **params):
    return db.execute(text(sql), params).mappings().one_or_none()


def rows(db, sql, **params):
    return list(db.execute(text(sql), params).mappings())


def value(db, sql, **params):
    return db.execute(text(sql), params).scalar()


def lockUser(db, userId):
    if value(db, """
        SELECT id FROM users WHERE id=:id AND consent_revoked_at IS NULL FOR UPDATE
    """, id=userId) is None:
        raise HTTPException(401, "Сессия завершена.")


def profileFor(db, userId):
    profile = row(db, """
        SELECT p.*, ARRAY(SELECT r.code FROM user_restrictions ur
            JOIN restriction_types r ON r.id=ur.restriction_id WHERE ur.user_id=p.user_id) AS exclusions
        FROM user_profiles p WHERE p.user_id=:id
    """, id=userId)
    if profile is None:
        raise HTTPException(409, "Сначала заполните анкету.")
    return profile


def venueFor(db, venueId, requireVerified=True):
    venue = row(db, """
        SELECT v.id, v.name, v.status, v.is_active,
            ARRAY(SELECT ve.equipment_code FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code WHERE ve.venue_id=v.id AND ve.operational AND et.archived_at IS NULL) AS equipment,
            ARRAY(SELECT ve.equipment_code FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code WHERE ve.venue_id=v.id AND ve.operational AND et.archived_at IS NULL AND ve.adjustable_load) AS adjustable_equipment
        FROM venues v WHERE v.id=:id
    """, id=venueId)
    if not venue or (requireVerified and not venue["is_active"]):
        raise HTTPException(404, "Площадка не найдена.")
    if requireVerified and venue["status"] != "verified":
        raise HTTPException(409, "Площадка ещё не проверена. Выберите подтверждённую площадку.")
    return venue


def currentProgram(db, userId):
    return row(db, """
        SELECT p.*, v.name AS venue_name FROM programs p JOIN venues v ON v.id=p.venue_id
        WHERE p.user_id=:id AND p.status='active'
    """, id=userId)


def sessionItems(db, sessionId, workoutId=None):
    return rows(db, """
        SELECT se.position, e.id AS exercise_id, se.exercise_id AS planned_exercise_id, e.card->>'name' AS name, e.pattern, e.unit,
            se.sets, se.target_min, se.target_max, se.rest_seconds, se.load_kg,
            EXISTS(SELECT 1 FROM venue_equipment ve JOIN exercise_equipment ee
                ON ee.equipment_code=ve.equipment_code AND ee.exercise_id=e.id
                JOIN program_sessions ps ON ps.id=se.session_id
                WHERE ve.venue_id=ps.venue_id AND ve.operational AND ve.adjustable_load) AS adjustable_load
        FROM session_exercises se LEFT JOIN workout_choices wc
            ON wc.position=se.position AND wc.workout_id=:workout_id
        JOIN exercises e ON e.id=COALESCE(wc.exercise_id, se.exercise_id)
        WHERE se.session_id=:id ORDER BY se.position
    """, id=sessionId, workout_id=workoutId)


def programResponse(db, program):
    sessions = rows(db, """
        SELECT ps.*, v.name AS venue_name, w.id AS workout_id, w.completed_at
        FROM program_sessions ps JOIN venues v ON v.id=ps.venue_id
        LEFT JOIN workouts w ON w.session_id=ps.id
        WHERE ps.program_id=:id ORDER BY ps.week, ps.day
    """, id=program["id"])
    return {
        **program, "sessions": [
            {**s, "items": [dict(item) for item in sessionItems(db, s["id"], s["workout_id"])]}
            for s in sessions
        ],
    }


@router.get("/history", name="workout_history")
def workoutHistory(currentUser: CurrentUser):
    with engine.connect() as db:
        return [dict(item) for item in rows(db, """
            SELECT w.id, ps.id AS session_id, ps.title, v.name AS venue_name, w.completed_at, w.rpe,
                GREATEST(1, round(EXTRACT(epoch FROM (w.completed_at-w.started_at))/60))::integer AS minutes,
                (SELECT max(amount) FROM workout_sets ws WHERE ws.workout_id=w.id
                    AND ws.exercise_id='pullups') AS pullups,
                ARRAY(SELECT jsonb_build_object('id',e.id,'name',e.card->>'name','unit',e.unit,
                    'best',max(ws.amount),'volume',sum(ws.amount))
                    FROM workout_sets ws JOIN exercises e ON e.id=ws.exercise_id
                    WHERE ws.workout_id=w.id GROUP BY e.id ORDER BY e.id) AS metrics
            FROM workouts w JOIN program_sessions ps ON ps.id=w.session_id JOIN venues v ON v.id=w.venue_id
            WHERE w.user_id=:id AND w.completed_at IS NOT NULL
            ORDER BY w.completed_at DESC, w.id DESC
        """, id=currentUser.id)]


def insertItems(db, sessionId, items):
    if not items:
        return
    db.execute(text("""
        INSERT INTO session_exercises
            (session_id, position, exercise_id, sets, target_min, target_max, rest_seconds)
        VALUES (:session_id, :position, :exercise_id, :sets, :target_min, :target_max, :rest_seconds)
    """), [
        dict(session_id=sessionId, position=position, exercise_id=item.exercise.id, sets=item.sets,
             target_min=item.targetMin, target_max=item.targetMax, rest_seconds=item.restSeconds)
        for position, item in enumerate(items, 1)
    ])


@router.get("/current", name="get_current")
def getCurrent(currentUser: CurrentUser):
    with engine.connect() as db:
        program = currentProgram(db, currentUser.id)
        return programResponse(db, program) if program else None


@router.get("/offline", name="prepare_offline")
def prepareOffline(currentUser: CurrentUser):
    with engine.connect().execution_options(isolation_level="REPEATABLE READ") as db:
        program = currentProgram(db, currentUser.id)
        if not program:
            return {"programme": None, "sessions": [], "last_completed_at": None}
        programme = programResponse(db, program)
        sessions = [
            sessionResponse(db, ownedSession(db, currentUser.id, item["id"]), currentUser.id, prepare=True)
            for item in programme["sessions"] if not item["completed_at"] and item["items"]
        ]
        return {"programme": programme, "sessions": sessions,
                "last_completed_at": lastCompletion(db, currentUser.id)}


@router.post("", status_code=201, dependencies=protect, name="create_program")
def createProgram(payload: VenueInput, currentUser: CurrentUser, today: ClientDate):
    with engine.begin() as db:
        lockUser(db, currentUser.id)
        profile = profileFor(db, currentUser.id)
        venue = venueFor(db, payload.venue_id)
        current = currentProgram(db, currentUser.id)
        if current:
            if value(db, """
                SELECT count(*) FROM program_sessions ps LEFT JOIN workouts w ON w.session_id=ps.id
                WHERE ps.program_id=:id AND w.completed_at IS NULL
                    AND EXISTS (SELECT 1 FROM session_exercises se WHERE se.session_id=ps.id)
            """, id=current["id"]):
                raise HTTPException(409, "Программа уже есть. Для неё можно сменить площадку.")
            db.execute(text("UPDATE programs SET status='archived' WHERE id=:id"), {"id": current["id"]})

        titles = generatorExercises(db)
        if not titles:
            raise HTTPException(503, "Справочник упражнений ещё не загружен.")
        start = today
        data = buildProgram(profile, titles, venue["equipment"], start)
        if not any(session["items"] for session in data):
            raise HTTPException(409, "Для вашей анкеты на этой площадке нет подходящих упражнений.")
        programId = value(db, """
            INSERT INTO programs (user_id,venue_id,start_date,generator_version)
            VALUES (:user_id,:venue_id,:start,'1.0') RETURNING id
        """, user_id=currentUser.id, venue_id=payload.venue_id, start=start)
        missing = {pattern for session in data for pattern in session["missing"]}
        if missing:
            alternatives = rows(db, """
                SELECT v.id, v.name, ARRAY(SELECT ve.equipment_code FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code
                    WHERE ve.venue_id=v.id AND ve.operational AND et.archived_at IS NULL) AS equipment
                FROM venues v WHERE v.is_active AND v.status='verified' AND v.id<>:venue
                ORDER BY v.id
            """, venue=payload.venue_id)
            level = difficultyLimit(profile, start)
            suggestions = {
                pattern: next((
                    candidate for candidate in alternatives
                    if rankCandidates(titles, pattern, candidate["equipment"], profile["exclusions"],
                                       level, profile["goal"])
                ), None)
                for pattern in missing
            }
            for session in data:
                for pattern in session["missing"]:
                    candidate = suggestions[pattern]
                    if candidate:
                        session["warnings"].append(
                            f'{patternsConstant[pattern]}: можно попробовать площадку «{candidate["name"]}» (№{candidate["id"]}).'
                        )

        for session in data:
            sessionId = value(db, """
                INSERT INTO program_sessions (program_id,venue_id,week,day,scheduled_on,title,estimated_seconds,warnings)
                VALUES (:program_id,:venue_id,:week,:day,:scheduled_on,:title,:estimated_seconds,
                        CAST(:warnings AS jsonb)) RETURNING id
            """, **{**session, "program_id": programId, "venue_id": payload.venue_id,
                    "warnings": json.dumps(session["warnings"])})
            insertItems(db, sessionId, session["items"])

        return programResponse(db, currentProgram(db, currentUser.id))


@router.post("/{program_id}/change-venue", dependencies=protect, name="change_venue")
def changeVenue(program_id: int, payload: VenueInput, currentUser: CurrentUser, today: ClientDate):
    with engine.begin() as db:
        lockUser(db, currentUser.id)
        program = currentProgram(db, currentUser.id)
        if not program or program["id"] != program_id:
            raise HTTPException(404, "Текущая программа не найдена.")
        venue = venueFor(db, payload.venue_id)
        if program["venue_id"] == payload.venue_id:
            return {"program": programResponse(db, program), "changes": []}

        profile = profileFor(db, currentUser.id)
        level = difficultyLimit(profile, today)
        exercises = generatorExercises(db)
        byId = {exercise.id: exercise for exercise in exercises}
        limit = profile["session_minutes"] * 60
        changes = []
        pending = rows(db, """
            SELECT ps.id, ps.warnings, ps.week, ps.day
            FROM program_sessions ps LEFT JOIN workouts w ON w.session_id=ps.id
            WHERE ps.program_id=:id AND ps.scheduled_on>=:today AND w.id IS NULL
            ORDER BY ps.week, ps.day
        """, id=program_id, today=today)
        if not pending:
            raise HTTPException(409, "В программе нет предстоящих занятий для смены площадки.")

        required = {"wellness": {"balance"}, "weight_loss": {"cardio"}}.get(profile["goal"], set())
        for session in pending:
            original = [
                Prescription(byId[item["exercise_id"]], item["sets"], item["target_min"],
                             item["target_max"], item["rest_seconds"])
                for item in sessionItems(db, session["id"])
            ]
            warnings = list(session["warnings"])
            revised = [item for item in original if compatible(
                item.exercise, venue["equipment"], profile["exclusions"], level,
            )]
            preserved = {item.exercise.pattern for item in revised}
            revised, trimmed = fitDuration(revised, limit, required)
            warnings.extend(trimmed)
            chosen = {item.exercise.pattern: item for item in revised}
            for item in original:
                if item.exercise.pattern in preserved:
                    continue
                candidates = rankCandidates(
                    exercises, item.exercise.pattern, venue["equipment"], profile["exclusions"],
                    level, profile["goal"], unit=item.exercise.unit,
                )
                candidates.sort(key=lambda ex: abs(ex.difficulty-item.exercise.difficulty))
                alternatives = (replace(item, exercise=candidate) for candidate in candidates)
                alternative = next((
                    proposed for proposed in alternatives if duration([*revised, proposed]) <= limit
                ), None)
                if alternative:
                    revised.append(alternative)
                    chosen[item.exercise.pattern] = alternative
                    changes.append(f'Неделя {session["week"]}, день {session["day"]}: {item.exercise.name} → {alternative.exercise.name}')
                else:
                    message = f"{patternsConstant[item.exercise.pattern]}: нет равноценной замены для «{item.exercise.name}»."
                    warnings.append(message)
                    changes.append(f'Неделя {session["week"]}, день {session["day"]}: {message}')

            revised = [chosen[item.exercise.pattern] for item in original if item.exercise.pattern in chosen]
            db.execute(text("DELETE FROM session_exercises WHERE session_id=:id"), {"id": session["id"]})
            insertItems(db, session["id"], revised)
            db.execute(text("""
                UPDATE program_sessions SET venue_id=:venue, estimated_seconds=:estimated,
                    warnings=CAST(:warnings AS jsonb) WHERE id=:id
            """), dict(venue=payload.venue_id, estimated=duration(revised), warnings=json.dumps(warnings), id=session["id"]))

        db.execute(text("UPDATE programs SET venue_id=:venue WHERE id=:id"),
                   {"venue": payload.venue_id, "id": program_id})
        return {"program": programResponse(db, currentProgram(db, currentUser.id)), "changes": changes}


def ownedSession(db, userId, sessionId):
    session = row(db, """
        SELECT ps.*, p.user_id, v.name AS venue_name, w.id AS workout_id, w.client_uuid, w.started_at, w.offline_revision, w.completed_at, w.rpe
        FROM program_sessions ps JOIN programs p ON p.id=ps.program_id
        JOIN venues v ON v.id=ps.venue_id LEFT JOIN workouts w ON w.session_id=ps.id
        WHERE p.user_id=:user AND ps.id=:id
    """, user=userId, id=sessionId)
    if not session:
        raise HTTPException(404, "Занятие не найдено.")
    return session


def sessionResponse(db, session, userId, *, prepare=False):
    workoutId = session["workout_id"]
    items = sessionItems(db, session["id"], workoutId)
    facts = rows(db, """
        SELECT position,set_number,exercise_id,amount,load_kg FROM workout_sets
        WHERE workout_id=:id ORDER BY position,set_number
    """, id=workoutId)
    alternatives = {}
    if (workoutId or prepare) and not session["completed_at"]:
        profile = profileFor(db, userId)
        venue = venueFor(db, session["venue_id"], requireVerified=False)
        allExercises = generatorExercises(db)
        level = difficultyLimit(profile, date.today())
        byId = {ex.id: ex for ex in allExercises}
        budget = max(profile["session_minutes"] * 60, session["estimated_seconds"])
        used = duration([
            Prescription(byId[item["exercise_id"]], item["sets"], item["target_min"],
                         item["target_max"], item["rest_seconds"]) for item in items
        ])
        for item in items:
            if any(fact["position"] == item["position"] for fact in facts):
                continue
            original = byId[item["exercise_id"]]
            candidates = rankCandidates(
                allExercises, item["pattern"], venue["equipment"], profile["exclusions"],
                level, profile["goal"], unit=item["unit"],
            )
            alternatives[item["position"]] = [
                {"id": ex.id, "name": ex.name,
                 "adjustable_load": bool(ex.equipment.intersection(venue["adjustable_equipment"]))} for ex in candidates
                if ex.id != original.id
                and used + (ex.tempoSeconds - original.tempoSeconds) * item["sets"]
                * item["target_max"] * int(item["unit"] == "reps") <= budget
            ]
    return {**session, "items": [dict(item) for item in items],
            "sets_done": [dict(item) for item in facts], "alternatives": alternatives}


@router.get("/sessions/{session_id}", name="get_session")
def getSession(session_id: int, currentUser: CurrentUser):
    with engine.connect() as db:
        return sessionResponse(db, ownedSession(db, currentUser.id, session_id), currentUser.id)


@router.post("/sessions/{session_id}/start", dependencies=protect, name="start_session")
def startSession(session_id: int, currentUser: CurrentUser):
    with engine.begin() as db:
        lockUser(db, currentUser.id)
        session = ownedSession(db, currentUser.id, session_id)
        if not session["workout_id"]:
            if not sessionItems(db, session_id):
                raise HTTPException(409, "В занятии нет подходящих упражнений.")
            reduceAfterBreak(db, currentUser.id, session_id, datetime.now(UTC))
            db.execute(text("""
                INSERT INTO workouts (user_id, session_id, venue_id)
                VALUES (:user,:id,:venue) ON CONFLICT (session_id) DO NOTHING
            """), {"user": currentUser.id, "id": session_id, "venue": session["venue_id"]})
        return sessionResponse(db, ownedSession(db, currentUser.id, session_id), currentUser.id)


def activeWorkout(db, userId, sessionId):
    lockUser(db, userId)
    session = ownedSession(db, userId, sessionId)
    if not session["workout_id"] or session["completed_at"]:
        raise HTTPException(409, "Сначала начните незавершённую тренировку.")
    return session


@router.put("/sessions/{session_id}/sets", dependencies=protect, name="save_set")
def saveSet(session_id: int, payload: WorkoutSetInput, currentUser: CurrentUser):
    with engine.begin() as db:
        session = activeWorkout(db, currentUser.id, session_id)
        items = sessionItems(db, session_id, session["workout_id"])
        item = next((it for it in items if it["position"] == payload.position), None)
        if not item or payload.set_number > item["sets"]:
            raise HTTPException(422, "Подход не входит в занятие.")
        db.execute(text("""
            INSERT INTO workout_sets (workout_id,position,set_number,exercise_id,amount)
            VALUES (:workout, :position, :set_number, :exercise, :amount)
            ON CONFLICT (workout_id,position,set_number) DO UPDATE SET amount=EXCLUDED.amount
        """), {**payload.model_dump(), "workout": session["workout_id"], "exercise": item["exercise_id"]})
        return sessionResponse(db, session, currentUser.id)


@router.post("/sessions/{session_id}/swap", dependencies=protect, name="swap_exercise")
def swapExercise(session_id: int, payload: SwapInput, currentUser: CurrentUser):
    with engine.begin() as db:
        session = activeWorkout(db, currentUser.id, session_id)
        choices = sessionResponse(db, session, currentUser.id)["alternatives"]
        if not any(choice["id"] == payload.exercise_id for choice in choices.get(payload.position, [])):
            raise HTTPException(422, "Упражнение не подходит или уже отмечен подход.")
        db.execute(text("""
            INSERT INTO workout_choices VALUES (:workout,:position,:exercise_id)
            ON CONFLICT (workout_id,position) DO UPDATE SET exercise_id=EXCLUDED.exercise_id
        """), {**payload.model_dump(), "workout": session["workout_id"]})
        return sessionResponse(db, session, currentUser.id)


@router.post("/sessions/{session_id}/finish", dependencies=protect, name="finish_session")
def finishSession(session_id: int, payload: FinishInput, currentUser: CurrentUser):
    with engine.begin() as db:
        lockUser(db, currentUser.id)
        session = ownedSession(db, currentUser.id, session_id)
        if not session["workout_id"]:
            raise HTTPException(409, "Сначала начните тренировку.")
        if not session["completed_at"]:
            if not value(db, "SELECT count(*) FROM workout_sets WHERE workout_id=:id", id=session["workout_id"]):
                raise HTTPException(409, "Отметьте хотя бы один подход.")
            finishAndAdapt(db, session["workout_id"], currentUser.id, datetime.now(UTC), payload.rpe)
        return sessionResponse(db, ownedSession(db, currentUser.id, session_id), currentUser.id)


def finishAndAdapt(db, workoutId, userId, completedAt, rpe):
    db.execute(text("UPDATE workouts SET completed_at=:at,rpe=:rpe WHERE id=:id"),
               {"rpe": rpe, "id": workoutId, "at": completedAt})
    adaptFuture(db, workoutId, userId, completedAt, profileFor(db, userId))


def validSyncTimes(payload):
    now = datetime.now(UTC)
    start, finish = payload.started_at, payload.completed_at
    if start.utcoffset() is None or (finish and finish.utcoffset() is None):
        raise HTTPException(422, "Дата тренировки должна содержать часовой пояс.")
    if start > now + timedelta(minutes=5) or (finish and (finish < start or finish > now + timedelta(minutes=5))):
        raise HTTPException(422, "Некорректное время тренировки.")
    if (finish is None) != (payload.rpe is None) or (finish and not payload.sets):
        raise HTTPException(422, "Для завершения требуются подходы и оценка.")


@router.post("/sessions/{session_id}/sync", dependencies=protect, name="sync_workout")
def syncWorkout(session_id: int, payload: WorkoutSync, currentUser: CurrentUser):
    if currentUser.id != payload.user_id:
        raise HTTPException(403, "Тренировка принадлежит другому аккаунту.")
    validSyncTimes(payload)

    with engine.begin() as db:
        lockUser(db, currentUser.id)
        session = ownedSession(db, currentUser.id, session_id)
        if session["workout_id"]:
            if session["client_uuid"] != payload.client_uuid:
                raise HTTPException(409, "Занятие уже начато на другом устройстве.")
            if session["offline_revision"] >= payload.revision:
                return sessionResponse(db, session, currentUser.id)
            if session["completed_at"]:
                raise HTTPException(409, "Занятие уже завершено.")
        else:
            if session["venue_id"] != payload.venue_id or not sessionItems(db, session_id):
                raise HTTPException(409, "Занятие изменилось на сервере. Данные остались на устройстве.")
            if value(db, "SELECT id FROM workouts WHERE client_uuid=:uuid", uuid=payload.client_uuid):
                raise HTTPException(409, "Идентификатор тренировки уже используется.")
            reduceAfterBreak(db, currentUser.id, session_id, payload.started_at)
            db.execute(text("""
                INSERT INTO workouts (client_uuid,user_id,session_id,venue_id,started_at)
                VALUES (:uuid,:user,:session,:venue,:started)
            """), {"uuid": payload.client_uuid, "user": currentUser.id, "session": session_id,
                   "venue": session["venue_id"], "started": payload.started_at})
            session = ownedSession(db, currentUser.id, session_id)

        workoutId = session["workout_id"]
        previousFacts = rows(db, """
            SELECT position,set_number,exercise_id,amount,load_kg FROM workout_sets WHERE workout_id=:id
        """, id=workoutId)
        byKey = {(fact.position, fact.set_number): fact for fact in payload.sets}
        if len(byKey) != len(payload.sets) or any(
            (old["position"], old["set_number"]) not in byKey or
            byKey[old["position"], old["set_number"]].exercise_id != old["exercise_id"]
            for old in previousFacts
        ):
            raise HTTPException(409, "Локальные подходы расходятся с сохранёнными на сервере.")

        db.execute(text("DELETE FROM workout_choices WHERE workout_id=:id"), {"id": workoutId})
        programmeItems = {item["position"]: item for item in sessionItems(db, session_id)}
        available = sessionResponse(db, session, currentUser.id, prepare=True)["alternatives"]
        used = {fact["position"]: fact["exercise_id"] for fact in previousFacts}
        for position, exerciseId in payload.choices.items():
            item = programmeItems.get(position)
            if not item or (used.get(position) != exerciseId and not any(
                entry["id"] == exerciseId for entry in available.get(position, ())
            )):
                raise HTTPException(409, "Замена упражнения больше не подходит к этому занятию.")
            db.execute(text("""
                INSERT INTO workout_choices(workout_id,position,exercise_id) VALUES (:id,:position,:exercise)
            """), {"id": workoutId, "position": position, "exercise": exerciseId})

        actualItems = {item["position"]: item for item in sessionItems(db, session_id, workoutId)}
        for fact in payload.sets:
            item = actualItems.get(fact.position)
            if (not item or fact.set_number > item["sets"] or fact.exercise_id != item["exercise_id"]
                or (fact.load_kg is not None and not item["adjustable_load"])):
                raise HTTPException(409, "Сохранённый подход расходится с текущим планом.")
            db.execute(text("""
                INSERT INTO workout_sets(workout_id,position,set_number,exercise_id,amount,load_kg)
                VALUES (:id,:position,:set_number,:exercise_id,:amount,:load_kg)
                ON CONFLICT(workout_id,position,set_number) DO UPDATE
                SET amount=EXCLUDED.amount, load_kg=EXCLUDED.load_kg
            """), {"id": workoutId, **fact.model_dump()})

        db.execute(text("UPDATE workouts SET offline_revision=:revision WHERE id=:id"),
                   {"revision": payload.revision, "id": workoutId})
        if payload.completed_at:
            finishAndAdapt(db, workoutId, currentUser.id, payload.completed_at, payload.rpe)
        return sessionResponse(db, ownedSession(db, currentUser.id, session_id), currentUser.id)
