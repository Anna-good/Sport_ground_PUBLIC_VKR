import type { FeatureCollection, Point } from 'geojson';
import { texts } from '../texts';

export type VenuePoint = { lat: number; lng: number };
export type VenueGeoJSON = FeatureCollection<Point, { venue_id: number }> & { truncated?: boolean };
export type VenueMapBounds = { west: number; south: number; east: number; north: number };
export type CatalogVenue = VenuePoint & {
  id: number;
  name: string;
  street: string | null;
  address: string | null;
  status: 'verified' | 'unverified';
  equipment: string[];
  equipment_labels: Record<string, string>;
  distance_m?: number | null;
};

export type VenuePageData = {
  items: CatalogVenue[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
};

export const equipmentLabels: Record<string, string> = {
  pull_up_bar: texts.turnik,
  push_up_bar: texts.perekladinaDlyaOtzhimaniy,
  parallel_bars: texts.brusya,
  double_parallel_bars: texts.dvoynyeBrusya,
  low_parallel_bars: texts.nizkieBrusyaUpory,
  monkey_bars: texts.rukokhod,
  wall_bars: texts.shvedskayaStenka,
  ab_bench: texts.skamyaDlyaPressa,
  gymnastic_rings: texts.gimnasticheskieKoltsa,
  climbing_rope: texts.kanat,
  poles: texts.stolby,
  maze: texts.labirint,
  lat_pulldown: texts.tyagaSverkhu,
};

export class VenueRequestError extends Error {
  constructor(readonly status: number) {
    super(texts.neUdalosZagruzitPloschadki);
  }
}

export async function venueRequest<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/venues' + path, { signal });
  if (!response.ok) throw new VenueRequestError(response.status);
  return response.json();
}
