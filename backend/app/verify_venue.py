import argparse

from sqlalchemy import text

from app.db import engine


def verify(venueId, equipment, source, adjustable=()):
    if set(adjustable) - set(equipment):
        raise ValueError("Регулируемый снаряд должен входить в подтверждённое оборудование.")
    with engine.begin() as db:
        if db.execute(text("""
            SELECT id FROM venues WHERE id=:id AND is_active FOR UPDATE
        """), {"id": venueId}).scalar_one_or_none() is None:
            raise ValueError("Активная площадка не найдена.")
        codes = set(db.execute(text("SELECT code FROM equipment_types")).scalars())
        unknown = set(equipment) - codes
        if unknown:
            raise ValueError("Неизвестное оборудование: " + ", ".join(sorted(unknown)))

        db.execute(text("""
            DELETE FROM venue_equipment WHERE venue_id=:id
            AND NOT (equipment_code = ANY(CAST(:codes AS text[])))
        """), {"id": venueId, "codes": equipment})
        if equipment:
            db.execute(text("""
                INSERT INTO venue_equipment(venue_id,equipment_code)
                VALUES (:id,:code) ON CONFLICT DO NOTHING
            """), [{"id": venueId, "code": code} for code in equipment])
        db.execute(text("""
            UPDATE venues SET status='verified', verified_at=now(), verified_source=:source
            WHERE id=:id
        """), {"id": venueId, "source": source})
        db.execute(text("""
            UPDATE venue_equipment SET adjustable_load=equipment_code=ANY(CAST(:adjustable AS text[]))
            WHERE venue_id=:id
        """), {"id": venueId, "adjustable": list(adjustable)})



if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Запись вручную подтверждённого оснащения")
    parser.add_argument("venue_id", type=int)
    parser.add_argument("--source", required=True, help="Источник проверки оснащения")
    parser.add_argument("--adjustable", action="append", default=[], help="Код подтверждённого тренажёра с регулируемым весом")
    options = parser.add_mutually_exclusive_group(required=True)
    options.add_argument("--equipment", action="append")
    options.add_argument("--no-equipment", action="store_true")
    args = parser.parse_args()
    if not args.source.strip():
        parser.error("Укажите источник проверки.")
    try:
        verify(args.venue_id, sorted(set(args.equipment or [])), args.source.strip(), args.adjustable)
    except ValueError as error:
        parser.error(str(error))
    print(f"Площадка {args.venue_id}: оснащение подтверждено.")
