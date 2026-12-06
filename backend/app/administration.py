import json
import unicodedata
from datetime import date, timedelta
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import text

from app.db import engine
from app.import_street_workout import equipmentConstant as streetLabels
from app.programGenerator import patternsConstant
from app.programs import row, rows, value
from app.schemas import CurrentUserResponse
from app.sessionAuth import CurrentUser, requireAllowedOrigin


router = APIRouter(tags=["Управление каталогом"])
origin = [Depends(requireAllowedOrigin)]
Code = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_-]{0,63}$")]
ExerciseId = Annotated[str, Field(pattern=r"^[a-z][a-z0-9_-]{0,79}$")]
Name = Annotated[str, Field(min_length=1, max_length=180)]
Category = Literal["Жим", "Тяга", "Ноги", "Кор", "Равновесие", "Кардио", "Без оборудования"]
ReportKind = Literal["broken", "removed", "added"]
ReportStatus = Literal["pending", "approved", "rejected"]


class CleanInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class EquipmentInput(CleanInput):
    code: Code
    name: Name


class InventoryItem(CleanInput):
    code: Annotated[str, Field(min_length=1, max_length=180)]
    quantity: int | None = Field(default=None, ge=1, le=1000)
    operational: bool = True
    adjustable_load: bool = False


class VenueInput(CleanInput):
    name: Name
    street: str | None = Field(default=None, max_length=180)
    address: str | None = Field(default=None, max_length=300)
    lat: float = Field(ge=-90, le=90, allow_inf_nan=False)
    lng: float = Field(ge=-180, le=180, allow_inf_nan=False)
    verification_source: str | None = Field(default=None, min_length=1, max_length=300)
    equipment: list[InventoryItem] = Field(default_factory=list, max_length=100)


class ImportedVenue(VenueInput):
    source_id: str = Field(min_length=1, max_length=120, pattern=r"^[a-zA-Z0-9_:.-]+$")
    equipment: list[InventoryItem | str] = Field(default_factory=list, max_length=100)


class ExerciseInput(CleanInput):
    id: ExerciseId
    name: Name
    categories: list[Category] = Field(min_length=1, max_length=7)
    muscles: list[Name] = Field(min_length=1, max_length=16)
    equipment_codes: list[Code] = Field(max_length=20)
    restriction_codes: list[Code] = Field(max_length=20)
    pattern: Code
    difficulty: int = Field(ge=1, le=5)
    unit: Literal["reps", "seconds"]
    tempo_seconds: int = Field(ge=1, le=60)
    easier_id: ExerciseId | None = None
    harder_id: ExerciseId | None = None
    easier: str = Field(default="", max_length=300)
    harder: str = Field(default="", max_length=300)
    steps: list[Annotated[str, Field(min_length=1, max_length=1000)]] = Field(min_length=1, max_length=20)


class ReportInput(CleanInput):
    kind: ReportKind
    equipment_code: Code
    comment: str = Field(default="", max_length=1500)


class Decision(CleanInput):
    decision: Literal["approved", "rejected"]
    note: str = Field(default="", max_length=1500)
    remaining_quantity: int | None = Field(default=None, ge=0, le=1000)


def adminOnly(user: CurrentUser) -> CurrentUserResponse:
    if user.role != "content_admin":
        raise HTTPException(403, "Требуется роль контент-администратора.")
    return user


def statsAccess(user: CurrentUser) -> CurrentUserResponse:
    if user.role not in {"content_admin", "customer_representative"}:
        raise HTTPException(403, "Доступ к статистике закрыт.")
    return user


Admin = Annotated[CurrentUserResponse, Depends(adminOnly)]
StatsViewer = Annotated[CurrentUserResponse, Depends(statsAccess)]


def audit(db, actor, action, entity, key, **details):
    db.execute(text("""
        INSERT INTO admin_audit (actor_id,action,entity,entity_id,details)
        VALUES (:actor,:action,:entity,:key,CAST(:details AS jsonb))
    """), {"actor": actor.id, "action": action, "entity": entity,
           "key": str(key), "details": json.dumps(details)})


def missing(message):
    raise HTTPException(404, message)


def conflict(message):
    raise HTTPException(409, message)


def invalid(message):
    raise HTTPException(422, message)


def requireActiveEquipment(db, codes, allowedArchived=()):
    if not codes:
        return {}
    listed = dict((item["code"], item["name"]) for item in rows(db, """
        SELECT code,name FROM equipment_types WHERE
            (archived_at IS NULL OR code=ANY(CAST(:allowed AS text[])))
            AND code=ANY(CAST(:codes AS text[])) FOR SHARE
    """, codes=list(codes), allowed=list(allowedArchived)))
    if set(listed) != set(codes):
        invalid("Неизвестные или архивные коды оборудования: " + ", ".join(sorted(set(codes)-set(listed))))
    return listed


def normalize(name):
    name = unicodedata.normalize("NFKC", name).casefold().replace("ё", "е")
    return " ".join(name.split())


def inventory(db, items, *, aliases=False, assigned=()):
    if aliases:
        catalog = rows(db, "SELECT code,name FROM equipment_types WHERE archived_at IS NULL")
        names = {}
        for entry in catalog:
            names.setdefault(normalize(entry["name"]), set()).add(entry["code"])
        extra = {**streetLabels, "horizontal_bar": "pull_up_bar", "parallel bars": "parallel_bars",
                 "перекладина": "pull_up_bar"}
        active = {entry["code"] for entry in catalog}
        for name, code in extra.items():
            if code in active:
                names.setdefault(normalize(name), set()).add(code)

        normalizedItems = []
        for item in items:
            key = normalize(item.code)
            if key in active:
                code = key
            else:
                codesForName = names.get(key, set())
                if len(codesForName) > 1:
                    invalid(f"Неоднозначное название оборудования «{item.code}». Укажите постоянный код.")
                code = next(iter(codesForName), item.code)
            normalizedItems.append(item.model_copy(update={"code": code}))
        items = normalizedItems
    codes = [item.code for item in items]
    if len(set(codes)) != len(codes):
        invalid("Один тип оборудования указан несколько раз.")
    requireActiveEquipment(db, codes, assigned)
    return items


venueSelect = """
    SELECT v.id,v.source_id,v.name,v.street,v.address,v.status,v.is_active,v.archived_at,v.verified_source,
        ST_Y(v.location::geometry) AS lat,ST_X(v.location::geometry) AS lng,
        COALESCE((
            SELECT jsonb_agg(jsonb_build_object('code',ve.equipment_code,'quantity',ve.quantity,
                'operational',ve.operational,'adjustable_load',ve.adjustable_load,
                'type_archived',et.archived_at IS NOT NULL) ORDER BY ve.equipment_code)
            FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code
            WHERE ve.venue_id=v.id
        ),'[]'::jsonb) AS equipment
    FROM venues v
"""


def venueRecord(db, venueId):
    return dict(row(db, venueSelect + " WHERE v.id=:id", id=venueId))


def replaceInventory(db, venueId, items):
    db.execute(text("DELETE FROM venue_equipment WHERE venue_id=:id"), {"id": venueId})
    if items:
        db.execute(text("""
            INSERT INTO venue_equipment(venue_id,equipment_code,quantity,operational,adjustable_load)
            VALUES (:id,:code,:quantity,:operational,:adjustable_load)
        """), [{"id": venueId, **item.model_dump()} for item in items])


def persistVenue(db, data, items, *, venueId=None, sourceId=None):
    params = {**data.model_dump(exclude={"equipment", "source_id"}), "id": venueId, "source_id": sourceId}
    if venueId is None:
        venueId = value(db, """
            INSERT INTO venues(source_id,name,street,address,location,is_active,status,verified_at,verified_source)
            VALUES (:source_id,:name,NULLIF(:street,''),NULLIF(:address,''),
                ST_SetSRID(ST_MakePoint(:lng,:lat),4326)::geography,true,
                CASE WHEN CAST(:verification_source AS text) IS NULL THEN 'unverified' ELSE 'verified' END,
                CASE WHEN CAST(:verification_source AS text) IS NULL THEN NULL ELSE now() END,:verification_source)
            ON CONFLICT (source_id) DO NOTHING RETURNING id
        """, **params)
        if venueId is None:
            conflict(f"Площадка с идентификатором {sourceId} уже существует.")
    else:
        updated = value(db, """
            UPDATE venues SET name=:name,street=NULLIF(:street,''),address=NULLIF(:address,''),
                location=ST_SetSRID(ST_MakePoint(:lng,:lat),4326)::geography,
                status=CASE WHEN CAST(:verification_source AS text) IS NULL THEN 'unverified' ELSE 'verified' END,
                verified_at=CASE WHEN CAST(:verification_source AS text) IS NULL THEN NULL ELSE now() END,
                verified_source=:verification_source
            WHERE id=:id AND archived_at IS NULL RETURNING id
        """, **params)
        if updated is None:
            missing("Активная запись площадки не найдена.")
    replaceInventory(db, venueId, items)
    return venueId


@router.get("/api/admin/venues", name="admin_venues")
def adminVenues(admin: Admin, q: Annotated[str, Query(max_length=180)] = "",
                 page: Annotated[int, Query(ge=1, le=10000)] = 1, archived: bool = False):
    filters = " WHERE (v.archived_at IS NOT NULL)=:archived AND strpos(lower(v.name||' '||v.source_id),lower(:q))>0"
    with engine.connect().execution_options(isolation_level="REPEATABLE READ") as db:
        count = value(db, "SELECT count(*) FROM venues v" + filters, q=q.strip(), archived=archived)
        pages = (count+29)//30
        page = min(page, max(1, pages))
        items = rows(db, venueSelect + filters + " ORDER BY v.name,v.id LIMIT 30 OFFSET :offset",
                     q=q.strip(), archived=archived, offset=(page-1)*30)
    return {"items": [dict(item) for item in items], "page": page, "pages": pages, "total": count}


@router.post("/api/admin/venues", dependencies=origin, status_code=201, name="admin_create_venue")
def adminCreateVenue(payload: VenueInput, admin: Admin):
    with engine.begin() as db:
        venueId = persistVenue(db, payload, inventory(db, payload.equipment), sourceId=f"manual:{uuid4()}")
        audit(db, admin, "create", "venue", venueId)
        return venueRecord(db, venueId)


@router.put("/api/admin/venues/{venue_id}", dependencies=origin, name="admin_update_venue")
def adminUpdateVenue(venue_id: int, payload: VenueInput, admin: Admin):
    with engine.begin() as db:
        assigned = [item["equipment_code"] for item in rows(db, """
            SELECT equipment_code FROM venue_equipment WHERE venue_id=:id
        """, id=venue_id)]
        persistVenue(db, payload, inventory(db, payload.equipment, assigned=assigned), venueId=venue_id)
        audit(db, admin, "edit", "venue", venue_id)
        return venueRecord(db, venue_id)


@router.post("/api/admin/venues/import", dependencies=origin, status_code=201, name="import_venues")
def importVenues(payload: list[ImportedVenue], admin: Admin):
    if not 1 <= len(payload) <= 1000:
        invalid("Файл должен содержать от 1 до 1000 площадок.")
    keys = [item.source_id for item in payload]
    if len(set(keys)) != len(keys):
        invalid("Файл содержит повторяющийся source_id.")
    with engine.begin() as db:
        newIds = []
        for item in payload:
            try:
                items = [InventoryItem(code=entry) if isinstance(entry, str) else entry
                         for entry in item.equipment]
                items = inventory(db, items, aliases=True)
                venueId = persistVenue(db, item.model_copy(update={"verification_source": None}),
                                         items, sourceId=item.source_id)
            except (ValidationError, HTTPException) as error:
                status = error.status_code if isinstance(error, HTTPException) else 422
                detail = error.detail if isinstance(error, HTTPException) else "Некорректное название оборудования."
                raise HTTPException(status, f"{item.source_id}: {detail}") from error
            newIds.append(venueId)
            audit(db, admin, "import", "venue", venueId, source_id=item.source_id)
        return {"count": len(newIds), "ids": newIds}


@router.get("/api/admin/equipment", name="admin_equipment")
def adminEquipment(admin: Admin):
    with engine.connect() as db:
        return [dict(item) for item in rows(db, "SELECT code,name,archived_at FROM equipment_types ORDER BY name,code")]


@router.post("/api/admin/equipment", dependencies=origin, status_code=201, name="create_equipment")
def createEquipment(payload: EquipmentInput, admin: Admin):
    with engine.begin() as db:
        code = value(db, """
            INSERT INTO equipment_types (code,name) VALUES (:code,:name)
            ON CONFLICT (code) DO NOTHING RETURNING code
        """, **payload.model_dump())
        if code is None:
            conflict("Этот код оборудования уже используется.")
        audit(db, admin, "create", "equipment", code)
        return payload


@router.put("/api/admin/equipment/{code}", dependencies=origin, name="edit_equipment")
def editEquipment(code: str, payload: EquipmentInput, admin: Admin):
    if code != payload.code:
        invalid("Код существующего оборудования нельзя изменить.")
    with engine.begin() as db:
        if value(db, "UPDATE equipment_types SET name=:name WHERE code=:code AND archived_at IS NULL RETURNING code",
                 **payload.model_dump()) is None:
            missing("Тип активного оборудования не найден.")
        audit(db, admin, "edit", "equipment", code)
        return payload


exerciseSelect = """
    SELECT e.id,e.pattern,e.unit,e.difficulty,e.tempo_seconds,e.easier_id,e.harder_id,e.archived_at,
        e.card->>'name' AS name,e.card->>'easier' AS easier,e.card->>'harder' AS harder,
        e.card->'categories' AS categories,e.card->'steps' AS steps,
        ARRAY(SELECT muscle FROM exercise_muscles WHERE exercise_id=e.id ORDER BY primary_muscle DESC,muscle) AS muscles,
        ARRAY(SELECT equipment_code FROM exercise_equipment WHERE exercise_id=e.id ORDER BY equipment_code) AS equipment_codes,
        ARRAY(SELECT rt.code FROM exercise_restrictions er JOIN restriction_types rt ON rt.id=er.restriction_id
              WHERE er.exercise_id=e.id ORDER BY rt.code) AS restriction_codes
    FROM exercises e
"""


@router.get("/api/admin/exercises", name="admin_exercises")
def adminExercises(admin: Admin):
    with engine.connect() as db:
        return {
            "items": [dict(item) for item in rows(db, exerciseSelect + " ORDER BY e.card->>'name', e.id")],
            "patterns": {**patternsConstant, "grip": "Хват"},
            "restrictions": [dict(item) for item in rows(db, "SELECT code,name FROM restriction_types ORDER BY name")],
        }


def exerciseFields(db, payload, assigned=()):
    if payload.pattern not in {*patternsConstant, "grip"}:
        invalid("Неизвестный паттерн движения.")
    labels = requireActiveEquipment(db, payload.equipment_codes, assigned)
    restrictions = rows(db, "SELECT id,code FROM restriction_types WHERE code=ANY(CAST(:codes AS text[]))",
                        codes=payload.restriction_codes)
    if len(restrictions) != len(set(payload.restriction_codes)):
        invalid("Указано неизвестное ограничение нагрузки.")
    if payload.easier_id and payload.easier_id == payload.harder_id:
        invalid("Облегчённое и усложнённое упражнения должны отличаться.")
    for candidate, easier in ((payload.easier_id, True), (payload.harder_id, False)):
        if not candidate:
            continue
        option = row(db, "SELECT difficulty FROM exercises WHERE id=:id AND archived_at IS NULL FOR SHARE", id=candidate)
        if candidate == payload.id or not option:
            invalid("Связанный вариант должен быть другим активным упражнением.")
        if (easier and option["difficulty"] >= payload.difficulty) or (
            not easier and option["difficulty"] <= payload.difficulty
        ):
            invalid("Проверьте сложность облегчённого и усложнённого варианта.")

    card = {
        "id": payload.id, "name": payload.name, "categories": payload.categories,
        "difficulty": payload.difficulty, "muscleTags": payload.muscles,
        "muscles": ", ".join(payload.muscles), "equipment": ", ".join(labels.values()) or "Без снаряда",
        "steps": payload.steps, "unit": "с" if payload.unit == "seconds" else "повт.",
        "easier": payload.easier, "harder": payload.harder, "alternatives": [],
    }
    return card, restrictions


def persistExercise(db, payload, create):
    previous = None
    assigned = []
    if not create:
        previous = row(db, """
            SELECT unit,card FROM exercises WHERE id=:id AND archived_at IS NULL FOR UPDATE
        """, id=payload.id)
        if not previous:
            missing("Активное упражнение не найдено.")
        assigned = [item["equipment_code"] for item in rows(db, """
            SELECT equipment_code FROM exercise_equipment WHERE exercise_id=:id
        """, id=payload.id)]
    card, restrictions = exerciseFields(db, payload, assigned)
    if previous:
        card["alternatives"] = previous["card"].get("alternatives", [])
    parameters = {**payload.model_dump(), "card": json.dumps(card)}
    if create:
        saved = value(db, """
            INSERT INTO exercises(id,card,pattern,difficulty,unit,tempo_seconds,easier_id,harder_id)
            VALUES (:id,CAST(:card AS jsonb),:pattern,:difficulty,:unit,:tempo_seconds,:easier_id,:harder_id)
            ON CONFLICT (id) DO NOTHING RETURNING id
        """, **parameters)
        if not saved:
            conflict("Этот ID упражнения уже используется.")
    else:
        if previous["unit"] != payload.unit and value(db, """
            SELECT EXISTS(SELECT 1 FROM session_exercises WHERE exercise_id=:id UNION ALL
                SELECT 1 FROM workout_sets WHERE exercise_id=:id UNION ALL
                SELECT 1 FROM workout_choices WHERE exercise_id=:id)
        """, id=payload.id):
            conflict("Упражнение используется в программе или истории. Создайте новый вариант с другой единицей.")
        db.execute(text("""
            UPDATE exercises SET card=CAST(:card AS jsonb),pattern=:pattern,difficulty=:difficulty,
                unit=:unit,tempo_seconds=:tempo_seconds,easier_id=:easier_id,harder_id=:harder_id
            WHERE id=:id
        """), parameters)
        for table in ("exercise_equipment", "exercise_restrictions", "exercise_muscles"):
            db.execute(text(f"DELETE FROM {table} WHERE exercise_id=:id"), {"id": payload.id})

    for code in dict.fromkeys(payload.equipment_codes):
        db.execute(text("INSERT INTO exercise_equipment VALUES (:id,:code)"), {"id": payload.id, "code": code})
    for restriction in restrictions:
        db.execute(text("INSERT INTO exercise_restrictions VALUES (:id,:restriction)"),
                   {"id": payload.id, "restriction": restriction["id"]})
    for i, muscle in enumerate(dict.fromkeys(payload.muscles)):
        db.execute(text("INSERT INTO exercise_muscles VALUES (:id,:muscle,:primary)"),
                   {"id": payload.id, "muscle": muscle, "primary": i == 0})


@router.post("/api/admin/exercises", dependencies=origin, status_code=201, name="create_exercise")
def createExercise(payload: ExerciseInput, admin: Admin):
    with engine.begin() as db:
        persistExercise(db, payload, True)
        audit(db, admin, "create", "exercise", payload.id)
        return {"id": payload.id}


@router.put("/api/admin/exercises/{exercise_id}", dependencies=origin, name="edit_exercise")
def editExercise(exercise_id: str, payload: ExerciseInput, admin: Admin):
    if exercise_id != payload.id:
        invalid("ID существующего упражнения нельзя изменить.")
    with engine.begin() as db:
        persistExercise(db, payload, False)
        audit(db, admin, "edit", "exercise", exercise_id)
        return {"id": exercise_id}


def archive(table, keyName, key, entity, admin):
    extra = ",is_active=false" if table == "venues" else ""
    with engine.begin() as db:
        result = value(db, f"""
            UPDATE {table} SET archived_at=now(){extra} WHERE {keyName}=:id AND archived_at IS NULL
            RETURNING {keyName}
        """, id=key)
        if result is None:
            missing("Активная запись не найдена.")
        audit(db, admin, "archive", entity, key)
    return Response(status_code=204)


@router.delete("/api/admin/venues/{venue_id}", dependencies=origin, status_code=204, name="archive_venue")
def archiveVenue(venue_id: int, admin: Admin):
    return archive("venues", "id", venue_id, "venue", admin)


@router.delete("/api/admin/equipment/{code}", dependencies=origin, status_code=204, name="archive_equipment")
def archiveEquipment(code: str, admin: Admin):
    return archive("equipment_types", "code", code, "equipment", admin)


@router.delete("/api/admin/exercises/{exercise_id}", dependencies=origin, status_code=204, name="archive_exercise")
def archiveExercise(exercise_id: str, admin: Admin):
    return archive("exercises", "id", exercise_id, "exercise", admin)

@router.get("/api/venues/{venue_id}/report-equipment", name="report_equipment")
def reportEquipment(venue_id: int, user: CurrentUser):
    if user.role != "user":
        raise HTTPException(403, "Сообщение может отправить занимающийся пользователь.")
    with engine.connect() as db:
        if not value(db, "SELECT id FROM venues WHERE id=:id AND is_active", id=venue_id):
            missing("Площадка не найдена.")
        return [dict(item) for item in rows(db, """
            SELECT e.code,e.name,COALESCE(ve.operational,false) AS present
            FROM equipment_types e LEFT JOIN venue_equipment ve ON ve.venue_id=:id AND ve.equipment_code=e.code
            WHERE e.archived_at IS NULL ORDER BY e.name
        """, id=venue_id)]


@router.post("/api/venues/{venue_id}/reports", dependencies=origin, status_code=201, name="submit_report")
def submitReport(venue_id: int, payload: ReportInput, user: CurrentUser):
    if user.role != "user":
        raise HTTPException(403, "Сообщение может отправить занимающийся пользователь.")
    with engine.begin() as db:
        requireActiveEquipment(db, [payload.equipment_code])
        if not value(db, "SELECT id FROM venues WHERE id=:id AND is_active FOR SHARE", id=venue_id):
            missing("Площадка не найдена.")
        if payload.kind != "added" and not value(db, """
            SELECT operational FROM venue_equipment WHERE venue_id=:id AND equipment_code=:code
        """, id=venue_id, code=payload.equipment_code):
            invalid("Этот снаряд больше не указан среди доступных.")
        reportId = value(db, """
            INSERT INTO venue_reports (venue_id,user_id,equipment_code,kind,comment)
            VALUES (:venue,:user,:equipment_code,:kind,:comment) RETURNING id
        """, venue=venue_id, user=user.id, **payload.model_dump())
        return {"id": reportId, "status": "pending"}


@router.get("/api/admin/reports", name="report_queue")
def reportQueue(admin: Admin, status: ReportStatus = "pending",
                 page: Annotated[int, Query(ge=1, le=10000)] = 1):
    with engine.connect().execution_options(isolation_level="REPEATABLE READ") as db:
        count = value(db, "SELECT count(*) FROM venue_reports WHERE status=:status", status=status)
        pages = (count + 29) // 30
        page = min(page, max(1, pages))
        result = rows(db, """
            SELECT r.id,r.venue_id,v.name AS venue,r.equipment_code,e.name AS equipment,r.kind,r.comment,
                   r.status,r.created_at,r.moderated_at,r.moderator_id,r.decision_note,ve.quantity
            FROM venue_reports r JOIN venues v ON v.id=r.venue_id
            JOIN equipment_types e ON e.code=r.equipment_code
            LEFT JOIN venue_equipment ve ON ve.venue_id=r.venue_id AND ve.equipment_code=r.equipment_code
            WHERE r.status=:status ORDER BY r.created_at DESC,r.id DESC LIMIT 30 OFFSET :offset
        """, status=status, offset=(page-1)*30)
    return {"items": [dict(item) for item in result], "page": page, "pages": pages, "total": count}


def changeInventoryForReport(db, report, remaining):
    venue, code, kind = report["venue_id"], report["equipment_code"], report["kind"]
    requireActiveEquipment(db, [code])
    if not value(db, "SELECT id FROM venues WHERE id=:id AND is_active FOR UPDATE", id=venue):
        conflict("Площадка больше не доступна в каталоге.")
    old = row(db, """
        SELECT quantity,operational,adjustable_load FROM venue_equipment
        WHERE venue_id=:venue AND equipment_code=:code
    """, venue=venue, code=code)
    available = old and old["operational"]
    quantity = old["quantity"] if available else 0
    if kind != "added" and not available:
        conflict("Этот снаряд уже исключён. Отклоните повторное сообщение.")
    if remaining is None:
        if kind == "added":
            remaining = None if quantity is None else quantity + 1
        else:
            remaining = 0 if quantity is None else quantity - 1
    if remaining is not None and remaining > 1000:
        invalid("Количество снарядов не может превышать 1000.")
    if kind == "added" and (remaining == 0 or
                           quantity is not None and remaining is not None and remaining <= quantity):
        invalid("После добавления число доступных снарядов должно вырасти.")
    if kind != "added" and quantity is not None and remaining >= quantity:
        invalid("После поломки или демонтажа число доступных снарядов должно уменьшиться.")
    if remaining == 0 and kind == "removed":
        db.execute(text("DELETE FROM venue_equipment WHERE venue_id=:venue AND equipment_code=:code"),
                   {"venue": venue, "code": code})
    else:
        db.execute(text("""
            INSERT INTO venue_equipment (venue_id,equipment_code,quantity,operational)
            VALUES (:venue,:code,:quantity,:operational)
            ON CONFLICT (venue_id,equipment_code) DO UPDATE
            SET quantity=EXCLUDED.quantity,operational=EXCLUDED.operational
        """), {"venue": venue, "code": code, "quantity": remaining or None, "operational": remaining != 0})
    return remaining


@router.post("/api/admin/reports/{report_id}/decision", dependencies=origin, name="moderate_report")
def moderateReport(report_id: int, payload: Decision, admin: Admin):
    with engine.begin() as db:
        report = row(db, "SELECT * FROM venue_reports WHERE id=:id FOR UPDATE", id=report_id)
        if not report:
            missing("Сообщение не найдено.")
        if report["status"] != "pending":
            conflict("Сообщение уже рассмотрено.")
        remaining = None
        if payload.decision == "approved":
            remaining = changeInventoryForReport(db, report, payload.remaining_quantity)
        db.execute(text("""
            UPDATE venue_reports SET status=:status,moderated_at=now(),moderator_id=:actor,decision_note=:note
            WHERE id=:id
        """), {"status": payload.decision, "actor": admin.id, "note": payload.note, "id": report_id})
        audit(db, admin, payload.decision, "report", report_id, venue_id=report["venue_id"],
              equipment_code=report["equipment_code"], remaining_quantity=remaining)
        return {"id": report_id, "status": payload.decision}


@router.get("/api/admin/audit", name="audit_log")
def auditLog(admin: Admin, page: Annotated[int, Query(ge=1, le=10000)] = 1):
    with engine.connect().execution_options(isolation_level="REPEATABLE READ") as db:
        count = value(db, "SELECT count(*) FROM admin_audit")
        pages = (count + 49) // 50
        page = min(page, max(1, pages))
        items = rows(db, """
            SELECT id,actor_id,action,entity,entity_id,details,created_at
            FROM admin_audit ORDER BY created_at DESC,id DESC LIMIT 50 OFFSET :offset
        """, offset=(page-1)*50)
    return {"items": [dict(entry) for entry in items], "page": page, "pages": pages, "total": count}


@router.get("/api/stats", name="aggregate_stats")
def aggregateStats(viewer: StatsViewer, start: date, end: date):
    if end < start or end - start > timedelta(days=365):
        invalid("Выберите период до 366 дней. Конец должен быть не раньше начала.")
    params = {"start": start, "end": end}
    window = """
        >= (CAST(:start AS date)::timestamp AT TIME ZONE 'Europe/Moscow')
        AND w.completed_at < ((CAST(:end AS date)+1)::timestamp AT TIME ZONE 'Europe/Moscow')
    """
    with engine.connect().execution_options(isolation_level="REPEATABLE READ") as db:
        byVenue = rows(db, f"""
            WITH completed AS (
                SELECT w.venue_id,count(*) AS workouts FROM workouts w
                WHERE w.completed_at {window} GROUP BY w.venue_id
            ), selected AS (
                SELECT ps.venue_id,count(DISTINCT p.id) AS programmes
                FROM programs p JOIN program_sessions ps ON ps.program_id=p.id
                WHERE p.start_date BETWEEN :start AND :end GROUP BY ps.venue_id
            )
            SELECT v.id,v.name,COALESCE(c.workouts,0) AS workouts,
                COALESCE(s.programmes,0) AS programmes
            FROM completed c FULL JOIN selected s ON s.venue_id=c.venue_id
            JOIN venues v ON v.id=COALESCE(c.venue_id,s.venue_id)
            ORDER BY workouts DESC,programmes DESC,v.name,v.id
        """, **params)
        byExercise = rows(db, f"""
            SELECT e.id,e.card->>'name' AS name,e.unit,count(DISTINCT w.id) AS workouts,count(*) AS sets,
                sum(ws.amount) AS volume
            FROM workout_sets ws JOIN workouts w ON w.id=ws.workout_id
            JOIN exercises e ON e.id=ws.exercise_id
            WHERE w.completed_at {window}
            GROUP BY e.id ORDER BY sets DESC,name,e.id
        """, **params)
        programmes = value(db, "SELECT count(*) FROM programs WHERE start_date BETWEEN :start AND :end", **params)
    return {"start": start, "end": end, "total_workouts": sum(item["workouts"] for item in byVenue),
            "total_programmes": programmes, "venues": [dict(item) for item in byVenue],
            "exercises": [dict(item) for item in byExercise]}
