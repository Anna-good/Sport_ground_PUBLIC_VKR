import { useMemo, useState } from 'react';
import { equipmentFilters, venues, type EquipmentKind } from '@/entities/venue';

export type VenueView = 'map' | 'list';

/** Состояние поиска и фильтров на странице «Площадки». */
export function useVenueFilter(initialQuery = '') {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<EquipmentKind | 'all'>('all');
  const [near, setNear] = useState(false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const res = venues.filter(
      (v) =>
        (filter === 'all' || v.equipment.some((e) => e.kind === filter)) &&
        (!q || `${v.name} ${v.addr}`.toLowerCase().includes(q)),
    );
    return near ? [...res].sort((a, b) => a.distM - b.distM) : res;
  }, [query, filter, near]);

  return { query, setQuery, filter, setFilter, near, setNear, list, equipmentFilters };
}
