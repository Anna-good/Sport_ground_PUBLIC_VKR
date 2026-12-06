import argparse
import json
from pathlib import Path


tagCodes = {
    "horizontal_bar": "pull_up_bar",
    "parallel_bars": "parallel_bars",
    "брусья": "parallel_bars",
}


def readCandidates(path):
    data = json.loads(path.read_text(encoding="utf-8"))

    for item in data["elements"]:
        tags = item.get("tags", {})
        if tags.get("leisure") != "fitness_station" and not tags.get("fitness_station"):
            continue

        point = item if item["type"] == "node" else item.get("center", {})
        if "lat" not in point or "lon" not in point:
            continue

        equipment = tags.get("fitness_station", "")

        yield {
            "source_id": f"osm:{item['type']}:{item['id']}",
            "name": tags.get("name") or "Спортивная станция",
            "lat": point["lat"],
            "lng": point["lon"],
            "tag": equipment,
            "suggested_codes": sorted({
                tagCodes[tag.strip()]
                for tag in equipment.split(";")
                if tag.strip() in tagCodes
            }),
        }


def main():
    parser = argparse.ArgumentParser(
        description="Предпросмотр и импорт спортивных объектов из выгрузки Overpass."
    )
    parser.add_argument("path", type=Path, help="Путь к JSON-файлу Overpass")

    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--all", action="store_true", help="Импортировать весь файл")
    mode.add_argument(
        "--id",
        action="append",
        default=[],
        help="Импортировать объект по ID. Можно указать несколько раз.",
    )

    args = parser.parse_args()
    candidates = {
        row["source_id"]: row
        for row in readCandidates(args.path)
    }

    print(f"Кандидатов во всей выгрузке: {len(candidates)}")

    if args.all:
        selected = list(candidates.values())
    elif args.id:
        missing = set(args.id) - candidates.keys()
        if missing:
            parser.error("В файле нет ID: " + ", ".join(sorted(missing)))

        selected = [candidates[sourceId] for sourceId in dict.fromkeys(args.id)]
    else:
        print("Предпросмотр вокруг Сокольников. Для записи всего файла добавьте --all.")
        for row in candidates.values():
            if 55.78 <= row["lat"] <= 55.82 and 37.64 <= row["lng"] <= 37.70:
                print(
                    row["source_id"],
                    row["lat"],
                    row["lng"],
                    row["name"],
                    row["tag"] or "тип снаряда не указан",
                    row["suggested_codes"],
                )
        return

    if not selected:
        print("Нет объектов для импорта.")
        return

    from sqlalchemy import text

    from app.db import engine

    statement = text("""
        INSERT INTO venues (source_id, name, location)
        VALUES (
            :source_id,
            :name,
            CAST(ST_SetSRID(ST_MakePoint(:lng, :lat), 4326) AS geography)
        )
        ON CONFLICT (source_id) DO NOTHING
    """)

    added = 0
    with engine.begin() as connection:
        for row in selected:
            result = connection.execute(statement, row)
            added += result.rowcount

    print(f"Обработано объектов: {len(selected)}")
    print(f"Добавлено как unverified: {added}")
    print(f"Уже было в базе: {len(selected) - added}")


if __name__ == "__main__":
    main()