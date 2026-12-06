import argparse
import csv
import json
import re
import sys
from pathlib import Path

equipmentConstant = {
    "Турник": "pull_up_bar",
    "Перекладина для отжиманий": "push_up_bar",
    "Брусья": "parallel_bars",
    "Двойные брусья": "double_parallel_bars",
    "Низкие брусья (упоры)": "low_parallel_bars",
    "Рукоход": "monkey_bars",
    "Шведская стенка": "wall_bars",
    "Скамья для пресса": "ab_bench",
    "Гимнастические кольца": "gymnastic_rings",
    "Канат": "climbing_rope",
    "Столбы": "poles",
    "Лабиринт": "maze",
}


def readCandidates(path):
    candidates = {}
    errors = []
    ids = set()
    empty = 0
    skipped = []
    total = 0
    lines = path.read_text(encoding="utf-8-sig").splitlines()

    for number, line in enumerate(lines, 1):
        if not line.strip() or (number <= 3 and line.startswith((
            "Площадки из карты Street Workout", "Формат строки:", "Оборудование отмечено",
        ))):
            continue
        total += 1
        try:
            description, coordinates, rawEquipment = line.split("|", 2)
            match = re.search(r"№\s*(\d+)", description)
            if match is None:
                raise ValueError("не найден номер после №")
            sourceId = f"street_workout:{int(match[1])}"
            if sourceId in ids:
                raise ValueError(f"повтор ID {sourceId}")
            ids.add(sourceId)
            lat, lng = map(float, coordinates.split(","))
            if not (-90 <= lat <= 90 and -180 <= lng <= 180):
                skipped.append(f"Строка {number}, {sourceId}: недопустимые координаты")
                continue
            equipment = json.loads(rawEquipment)
            if not isinstance(equipment, list) or any(
                not isinstance(name, str) or name not in equipmentConstant for name in equipment
            ):
                raise ValueError("неизвестное оборудование или неверный JSON")
            if not equipment:
                empty += 1
                continue
            candidates[sourceId] = {
                "source_id": sourceId, "lat": lat, "lng": lng,
                "equipment": sorted({equipmentConstant[name] for name in equipment}),
            }
        except (ValueError, TypeError) as error:
            errors.append(f"Строка {number}: {error}")

    return candidates, errors, empty, skipped, total


def readAddresses(path, candidates):
    addresses = {}
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        if not {"source_id", "street", "address_source", "status"} <= set(reader.fieldnames or []):
            raise ValueError("Нужны столбцы source_id,street,address_source,status")
        seen = set()
        for row in reader:
            sourceId = (row["source_id"] or "").strip()
            street = (row["street"] or "").strip()
            source = (row["address_source"] or "").strip()
            status = (row["status"] or "").strip()
            if sourceId not in candidates or sourceId in seen:
                raise ValueError(f"Неизвестный или повторный ID в адресах: {sourceId}")
            seen.add(sourceId)
            if status not in ("", "review", "confirmed"):
                raise ValueError(f"Неверный статус адреса для {sourceId}")
            if status == "confirmed":
                if not street or not source:
                    raise ValueError(f"Для {sourceId} нужны улица и источник адреса")
                addresses[sourceId] = {"street": street, "address_source": source}
    return addresses


def readBoundary(path):
    boundary = json.loads(path.read_text(encoding="utf-8"))
    if boundary.get("type") == "FeatureCollection":
        features = boundary.get("features", [])
        if len(features) != 1:
            raise ValueError("Файл границы должен содержать один объект Москвы")
        boundary = features[0]
    if boundary.get("type") == "Feature":
        boundary = boundary["geometry"]
    if boundary.get("type") not in ("Polygon", "MultiPolygon"):
        raise ValueError("Граница Москвы должна быть Polygon или MultiPolygon в WGS84")
    return json.dumps(boundary)


def replaceCatalog(rows, boundary, apply, expectedActive):
    from sqlalchemy import text

    from app.db import engine

    with engine.begin() as db:
        valid = db.execute(text("""
            SELECT ST_IsValid(g) AND NOT ST_IsEmpty(g)
            FROM (SELECT ST_GeomFromGeoJSON(:boundary) AS g) boundary
        """), {"boundary": boundary}).scalar_one()
        if not valid:
            raise ValueError("Геометрия границы Москвы пуста или повреждена")

        inside = set(db.execute(text("""
            SELECT p.source_id
            FROM jsonb_to_recordset(CAST(:rows AS jsonb))
                AS p(source_id text, lng double precision, lat double precision)
            WHERE ST_Covers(
                ST_SetSRID(ST_GeomFromGeoJSON(:boundary), 4326),
                ST_SetSRID(ST_MakePoint(p.lng, p.lat), 4326)
            )
        """), {"rows": json.dumps(rows), "boundary": boundary}).scalars())
        ready = [row for row in rows if row["source_id"] in inside]
        outside = [row["source_id"] for row in rows if row["source_id"] not in inside]
        print(f"Подтверждённых адресов внутри Москвы: {len(ready)}")
        print(f"За пределами границы: {len(outside)}")
        for sourceId in outside:
            print(f"{sourceId}: вне границы Москвы")
        if not apply:
            return
        if not ready:
            raise ValueError("Нет готовых площадок. Текущий каталог сохранён")
        if len(ready) != expectedActive:
            raise ValueError(
                f"Ожидалось {expectedActive} активных площадок, готово {len(ready)}. "
                "Текущий каталог сохранён"
            )

        db.execute(text("LOCK TABLE venues IN SHARE ROW EXCLUSIVE MODE"))
        db.execute(text("""
            INSERT INTO equipment_types (code, name) VALUES (:code, :name)
            ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
        """), [{"code": code, "name": name} for name, code in equipmentConstant.items()])
        payload = {"rows": json.dumps(ready)}
        db.execute(text("""
            INSERT INTO venues (source_id, name, street, address, address_source, location, is_active)
            SELECT source_id, street, street, street, address_source,
                   ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography, true
            FROM jsonb_to_recordset(CAST(:rows AS jsonb))
                AS p(source_id text, street text, address_source text, lng double precision, lat double precision)
            ON CONFLICT (source_id) DO UPDATE SET
                name = EXCLUDED.name, street = EXCLUDED.street, address = EXCLUDED.address,
                address_source = EXCLUDED.address_source, location = EXCLUDED.location,
                is_active = true WHERE venues.archived_at IS NULL
        """), payload)
        db.execute(text("""
            DELETE FROM venue_equipment ve USING venues v
            WHERE ve.venue_id = v.id AND v.status = 'unverified' AND v.archived_at IS NULL AND v.source_id IN (
                SELECT source_id FROM jsonb_to_recordset(CAST(:rows AS jsonb)) AS p(source_id text)
            )
        """), payload)
        db.execute(text("""
            INSERT INTO venue_equipment (venue_id, equipment_code)
            SELECT v.id, equipment.code
            FROM jsonb_to_recordset(CAST(:rows AS jsonb)) AS p(source_id text, equipment jsonb)
            JOIN venues v ON v.source_id = p.source_id
            CROSS JOIN LATERAL jsonb_array_elements_text(p.equipment) AS equipment(code)
            WHERE v.status = 'unverified' AND v.archived_at IS NULL
        """), payload)
        result = db.execute(text("""
            UPDATE venues SET is_active = false
            WHERE is_active AND source_id NOT LIKE 'demo:training:%' AND source_id NOT IN (
                SELECT source_id FROM jsonb_to_recordset(CAST(:rows AS jsonb)) AS p(source_id text)
            )
        """), payload)
        inactive = result.rowcount

    print(f"Активировано площадок: {len(ready)}. Выведено из выдачи: {inactive}.")


def main():
    parser = argparse.ArgumentParser(description="Проверка и замена каталога Street Workout")
    parser.add_argument("path", type=Path)
    parser.add_argument("--addresses", type=Path)
    parser.add_argument("--boundary", type=Path)
    parser.add_argument("--address-template", type=Path)
    parser.add_argument("--expected-active", type=int)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="Проверить, по умолчанию")
    mode.add_argument("--replace-catalog", action="store_true", help="Активировать новый набор")
    args = parser.parse_args()

    try:
        candidates, errors, empty, skipped, total = readCandidates(args.path)
        print(f"Строк: {total}. С оборудованием: {len(candidates)}. Без оборудования: {empty}. "
              f"Некорректные координаты: {len(skipped)}. Ошибок формата: {len(errors)}.")
        for reason in skipped:
            print(reason)
        for error in errors:
            print(error, file=sys.stderr)
        if errors:
            parser.exit(1)

        if args.address_template:
            with args.address_template.open("x", encoding="utf-8", newline="") as file:
                columns = ["source_id", "lat", "lng", "street", "address_source", "status"]
                writer = csv.DictWriter(file, fieldnames=columns, extrasaction="ignore")
                writer.writeheader()
                writer.writerows(candidates.values())

        if args.replace_catalog and not (args.addresses and args.boundary and args.expected_active):
            parser.error("Для замены нужны --addresses, --boundary и --expected-active")
        if args.addresses:
            addresses = readAddresses(args.addresses, candidates)
            rows = [{**candidates[key], **address} for key, address in addresses.items()]
            pending = candidates.keys() - addresses.keys()
            print(f"Подтверждённых адресов: {len(rows)}. На проверке: {len(pending)}.")
            if not args.replace_catalog:
                for sourceId in sorted(pending):
                    print(f"{sourceId}: улица не подтверждена")
            if args.boundary:
                replaceCatalog(rows, readBoundary(args.boundary), args.replace_catalog, args.expected_active)
        if not args.replace_catalog:
            print("Проверка завершена. Данные в базе не изменялись.")
    except (OSError, ValueError) as error:
        parser.exit(1, f"Ошибка: {error}\n")


if __name__ == "__main__":
    main()
