from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text

from app.apiSecurity import limitCatalogRequests
from app.db import engine

router = APIRouter(prefix="/api/venues", tags=["venues"], dependencies=[Depends(limitCatalogRequests)])
pageSize = 20
mapPointLimit = 1000

venueColumns = """
    v.id, COALESCE(v.street, v.name) AS name, v.street,
    v.address, v.status,
    ST_Y(v.location::geometry) AS lat,
    ST_X(v.location::geometry) AS lng,
    ARRAY(
        SELECT ve.equipment_code FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code
        WHERE ve.venue_id = v.id AND ve.operational AND et.archived_at IS NULL ORDER BY ve.equipment_code
    ) AS equipment,
    COALESCE((
        SELECT jsonb_object_agg(et.code, et.name)
        FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code
        WHERE ve.venue_id=v.id AND ve.operational AND et.archived_at IS NULL
    ),'{}'::jsonb) AS equipment_labels
"""

filteredVenues = """
    FROM venues v
    CROSS JOIN (
        SELECT ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography AS point
    ) origin
    WHERE v.is_active
        AND (NOT :verified OR v.status = 'verified')
        AND (:query = '' OR strpos(lower(COALESCE(v.street, v.name)), lower(:query)) > 0)
        AND (CAST(:equipment AS text) IS NULL OR EXISTS (
            SELECT 1 FROM venue_equipment ve JOIN equipment_types et ON et.code=ve.equipment_code
            WHERE ve.venue_id = v.id AND ve.operational AND et.archived_at IS NULL AND (
                ve.equipment_code = :equipment OR (
                    :equipment = 'parallel_bars'
                    AND ve.equipment_code IN ('double_parallel_bars', 'low_parallel_bars')
                )
            )
        ))
        AND (origin.point IS NULL OR ST_DWithin(v.location, origin.point, :radius))
"""


def catalogFilters(
    equipment: Annotated[str | None, Query(max_length=64)] = None,
    q: Annotated[str, Query(max_length=200)] = "",
    lat: Annotated[float | None, Query(ge=-90, le=90)] = None,
    lng: Annotated[float | None, Query(ge=-180, le=180)] = None,
    radius: Annotated[int, Query(gt=0, le=25000)] = 5000,
    verified: bool = False,
):
    if (lat is None) != (lng is None):
        raise HTTPException(422, detail="Укажите широту и долготу вместе")
    return {"equipment": equipment or None, "query": q.strip(), "lat": lat, "lng": lng,
            "radius": radius, "verified": verified}


Filters = Annotated[dict, Depends(catalogFilters)]


def venuePage(filters: dict, page: int):
    with engine.connect().execution_options(isolation_level="REPEATABLE READ") as connection:
        total = connection.execute(text(f"SELECT count(*) {filteredVenues}"), filters).scalar_one()
        pages = (total + pageSize - 1) // pageSize
        page = min(page, max(1, pages))
        rows = connection.execute(text(f"""
            SELECT {venueColumns}, ST_Distance(v.location, origin.point) AS distance_m
            {filteredVenues}
            ORDER BY distance_m, CASE WHEN origin.point IS NULL THEN COALESCE(v.street, v.name) END, v.id
            LIMIT :limit OFFSET :offset
        """), {**filters, "limit": pageSize, "offset": (page - 1) * pageSize})
        return {"items": [dict(row) for row in rows.mappings()], "page": page,
                "page_size": pageSize, "total": total, "total_pages": pages}


@router.get("", name="list_venues")
def listVenues(filters: Filters, page: Annotated[int, Query(ge=1)] = 1):
    return venuePage(filters, page)


@router.get("/nearby")
def nearby(filters: Filters, page: Annotated[int, Query(ge=1)] = 1):
    if filters["lat"] is None:
        raise HTTPException(422, detail="Для поиска рядом нужны координаты")
    return venuePage(filters, page)


@router.get("/map", name="map_venues")
def mapVenues(
    filters: Filters,
    west: Annotated[float | None, Query(ge=-180, le=180)] = None,
    south: Annotated[float | None, Query(ge=-90, le=90)] = None,
    east: Annotated[float | None, Query(ge=-180, le=180)] = None,
    north: Annotated[float | None, Query(ge=-90, le=90)] = None,
):
    boundsClause = ""
    if None not in (west, south, east, north):
        if not (0 < east - west <= 8 and 0 < north - south <= 4):
            raise HTTPException(422, detail="Выберите меньшую область на карте.")
        boundsClause = "AND ST_Intersects(v.location::geometry, ST_MakeEnvelope(:west, :south, :east, :north, 4326))"
    elif any(bound is not None for bound in (west, south, east, north)) or filters["lat"] is None:
        raise HTTPException(422, detail="Укажите все границы карты или координаты для поиска рядом.")
    with engine.connect() as connection:
        rows = connection.execute(text(f"""
            SELECT v.id, ST_X(v.location::geometry) AS lng, ST_Y(v.location::geometry) AS lat
            {filteredVenues}
            {boundsClause}
            ORDER BY v.id
            LIMIT :limit
        """), {**filters, "west": west, "south": south, "east": east, "north": north,
               "limit": mapPointLimit + 1}).mappings().all()
        features = [
            {"type": "Feature", "id": row.id, "properties": {"venue_id": row.id},
             "geometry": {"type": "Point", "coordinates": [row.lng, row.lat]}}
            for row in rows[:mapPointLimit]
        ]
    return {"type": "FeatureCollection", "features": features, "truncated": len(rows) > mapPointLimit}


@router.get("/equipment", name="equipment_types")
def equipmentTypes():
    with engine.connect() as connection:
        rows = connection.execute(text("""
            SELECT e.code, e.name FROM equipment_types e
            WHERE e.archived_at IS NULL AND EXISTS (
                SELECT 1 FROM venue_equipment ve JOIN venues v ON v.id = ve.venue_id
                JOIN equipment_types et ON et.code=ve.equipment_code
                WHERE v.is_active AND ve.operational AND et.archived_at IS NULL AND (
                    ve.equipment_code = e.code OR (
                        e.code = 'parallel_bars'
                        AND ve.equipment_code IN ('double_parallel_bars', 'low_parallel_bars')
                    )
                )
            ) ORDER BY e.name
        """)).mappings()
        return [dict(row) for row in rows]


@router.get("/{venue_id}", name="get_venue")
def getVenue(venue_id: int):
    with engine.connect() as connection:
        row = connection.execute(text(f"""
            SELECT {venueColumns} FROM venues v WHERE v.id = :venue_id AND v.is_active
        """), {"venue_id": venue_id}).mappings().one_or_none()
        if row is None:
            raise HTTPException(status_code=404, detail="Площадка не найдена")
        return dict(row)
