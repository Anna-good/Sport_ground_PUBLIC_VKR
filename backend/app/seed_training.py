import argparse
import json
from pathlib import Path

from sqlalchemy import text

from app.db import engine

# id: (паттерн, снаряд, исключения, облегчённый, усложнённый)
metadata = {
    "dips": ("vertical_push", "parallel_bars", "", None, None),
    "australian": ("horizontal_pull", "push_up_bar", "", None, None),
    "pullups": ("vertical_pull", "pull_up_bar", "hangs", None, None),
    "squats": ("knee", None, "deep_squats", None, "lunges"),
    "lunges": ("knee", None, "", "squats", None),
    "legraise": ("core", "pull_up_bar", "hangs", "plank", None),
    "plank": ("core", None, "floor_exercises", None, "legraise"),
    "balance": ("balance", None, "", None, None),
    "bench-crunch": ("core", "ab_bench", "", None, None),
    "monkey-hang": ("grip", "monkey_bars", "hangs", None, None),
    "wall-squat": ("knee", "wall_bars", "deep_squats", None, None),
    "chest-press": ("horizontal_push", "chest_press", "", None, None),
    "lat-pulldown": ("vertical_pull", "lat_pulldown", "", None, None),
    "leg-press": ("knee", "leg_press", "deep_squats", None, None),
    "elliptical": ("cardio", "elliptical", "", None, None),
    "stepper": ("cardio", "stepper", "", None, None),
    "pendulum": ("core", "pendulum", "", None, None),
    "strap-row": ("horizontal_pull", "straps", "", None, "rope-pull"),
    "rope-pull": ("horizontal_pull", "climbing_rope", "", "strap-row", None),
    "pushups": ("horizontal_push", None, "floor_exercises", None, None),
    "brisk-walk": ("cardio", None, "", None, "easy-run"),
    "easy-run": ("cardio", None, "spinal_loading", "brisk-walk", None),
    "wall-pushups": ("horizontal_push", "wall_bars", "", None, "pushups"),
    "glute-bridge": ("hip", None, "floor_exercises", None, None),
    "standing-hip-hinge": ("hip", None, "", None, None),
    "pike-pushups": ("vertical_push", None, "floor_exercises", None, None),
}

additionalCards = [
    ("wall-pushups", "Отжимания с опорой на шведскую стенку", "Грудь", "Шведская стенка", "Жим", 1,
     ["Поставьте ладони на устойчивую перекладину.", "Согните локти, затем выпрямите руки без рывка."], "Короткая амплитуда", "Отжимания от пола"),
    ("glute-bridge", "Ягодичный мост", "Ягодицы", "Без снаряда", "Ноги", 1,
     ["Лягте на спину, согните колени и поставьте стопы на землю.", "Поднимите таз без прогиба и плавно опустите."], "Меньшая амплитуда", "Короткая пауза наверху"),
    ("standing-hip-hinge", "Наклон с отведением таза", "Ягодицы", "Без снаряда", "Ноги", 1,
     ["Слегка согните колени и отведите таз назад.", "Сохраняя нейтральное положение спины, вернитесь в стойку."], "Меньшая амплитуда", "Пауза в нижней точке"),
    ("pike-pushups", "Отжимания уголком", "Плечевой пояс", "Без снаряда", "Жим", 3,
     ["Встаньте в упор, поднимите таз и перенесите часть веса на руки.", "Согните локти и вернитесь в исходное положение."], "Меньшая амплитуда", "Пауза в нижней точке"),
]


def cards():
    base = json.loads((Path(__file__).parent / "data/exerciseCards.json").read_text(encoding="utf-8"))
    for identifier, name, muscle, equipment, category, level, steps, easier, harder in additionalCards:
        categories = [category] if equipment != "Без снаряда" else [category, "Без оборудования"]
        base.append(dict(id=identifier, name=name, muscles=muscle, muscleTags=[muscle],
                         equipment=equipment, categories=categories, difficulty=level,
                         steps=steps, easier=easier, harder=harder, unit="повт.", alternatives=[]))
    return base


def seed(demo=False):
    with engine.begin() as db:
        insertedIds = set()
        for card in cards():
            identifier = card["id"]
            pattern, equipment, restrictions, _, _ = metadata[identifier]
            if equipment:
                db.execute(text("""
                    INSERT INTO equipment_types(code,name) VALUES (:code, :name)
                    ON CONFLICT (code) DO NOTHING
                """), {"code": equipment, "name": card["equipment"]})
            created = db.execute(text("""
                INSERT INTO exercises (id, card, pattern, difficulty, unit, tempo_seconds)
                VALUES (:id, CAST(:card AS jsonb), :pattern, :difficulty, :unit, :tempo)
                ON CONFLICT (id) DO NOTHING RETURNING id
            """), dict(id=identifier, card=json.dumps(card), pattern=pattern,
                       difficulty=card["difficulty"], unit="seconds" if card["unit"] == "с" else "reps",
                       tempo=3 if pattern in {"knee", "hip"} else 4)).scalar_one_or_none()
            if created is None:
                continue
            insertedIds.add(identifier)
            if equipment:
                db.execute(text("INSERT INTO exercise_equipment VALUES (:id, :code)"),
                           {"id": identifier, "code": equipment})
            for index, muscle in enumerate(card["muscleTags"]):
                db.execute(text("""
                    INSERT INTO exercise_muscles VALUES (:id, :muscle, :primary)
                    ON CONFLICT DO NOTHING
                """), {"id": identifier, "muscle": muscle, "primary": index == 0})
            for code in restrictions.split():
                restriction = db.execute(text("SELECT id FROM restriction_types WHERE code=:code"),
                                         {"code": code}).scalar_one_or_none()
                if restriction is None:
                    raise ValueError(f"Сначала выполните seed_restrictions.sql: отсутствует {code}")
                db.execute(text("INSERT INTO exercise_restrictions VALUES (:id, :restriction)"),
                           {"id": identifier, "restriction": restriction})

        for identifier in sorted(insertedIds):
            _, _, _, easier, harder = metadata[identifier]
            db.execute(text("UPDATE exercises SET easier_id=:easier, harder_id=:harder WHERE id=:id"),
                       dict(id=identifier, easier=easier, harder=harder))

        if demo:
            for label, equipment, lng in (("А", "pull_up_bar", 37.669), ("Б", "lat_pulldown", 37.673)):
                venueId = db.execute(text("""
                    INSERT INTO venues (source_id, name, location, status, verified_at, verified_source, is_active)
                    VALUES (:id, :name, ST_SetSRID(ST_MakePoint(:lng, 55.795), 4326)::geography,
                            'verified', now(), 'Учебные данные', true)
                    ON CONFLICT (source_id) DO NOTHING RETURNING id
                """), {"id": f"demo:training:{equipment}",
                       "name": f"Учебная площадка {label} · {('турник' if label == 'А' else 'тяга сверху')}",
                       "lng": lng}).scalar_one_or_none()
                if venueId is None:
                    continue
                for code in (equipment, "push_up_bar", "parallel_bars"):
                    db.execute(text("""
                        INSERT INTO venue_equipment (venue_id, equipment_code)
                        VALUES (:venue, :code) ON CONFLICT DO NOTHING
                    """), {"venue": venueId, "code": code})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--demo-venues", action="store_true")
    seed(parser.parse_args().demo_venues)
