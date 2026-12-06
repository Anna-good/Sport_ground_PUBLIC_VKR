import { authRequest, jsonBody } from '@/shared/api/authenticated';
import { texts } from '../texts';

export type Page<T> = { items: T[]; page: number; pages: number; total: number };
export type Equipment = { code: string; name: string; archived_at: string | null };
export type Inventory = { code: string; quantity: number | null; operational: boolean; adjustable_load: boolean };
export type VenueInput = {
  name: string; street: string | null; address: string | null; lat: number; lng: number;
  verification_source: string | null; equipment: Inventory[];
};
export type Venue = Omit<VenueInput, 'verification_source'> & {
  id: number; source_id: string; is_active: boolean; status: string; archived_at: string | null;
  verified_source: string | null; equipment: (Inventory & { type_archived: boolean })[];
};
export type ExerciseInput = {
  id: string; name: string; categories: string[]; muscles: string[]; equipment_codes: string[];
  restriction_codes: string[]; pattern: string; difficulty: number; unit: 'reps' | 'seconds';
  tempo_seconds: number; easier_id: string | null; harder_id: string | null;
  steps: string[]; easier: string; harder: string;
};
export type Exercise = ExerciseInput & { archived_at: string | null };
export type Exercises = { items: Exercise[]; patterns: Record<string, string>; restrictions: Equipment[] };
export const reportKinds = { broken: texts.snaryadSloman, removed: texts.snaryadDemontirovan, added: texts.novyySnaryad } as const;
export type ReportStatus = 'pending' | 'approved' | 'rejected';
export type Report = {
  id: number; venue_id: number; venue: string; equipment: string; kind: keyof typeof reportKinds;
  comment: string; status: ReportStatus; decision_note: string | null; moderated_at: string | null;
  moderator_id: number | null; created_at: string; quantity: number | null;
};
export type AuditEntry = {
  id: number; actor_id: number | null; action: string; entity: string; entity_id: string;
  details: Record<string, unknown>; created_at: string;
};
export type Stats = {
  total_workouts: number; total_programmes: number;
  venues: { id: number; name: string; workouts: number; programmes: number }[];
  exercises: { id: string; name: string; unit: 'reps' | 'seconds'; workouts: number; sets: number; volume: number }[];
};

export const adminApi = {
  venues: (query: string, page: number, archived: boolean, signal?: AbortSignal) =>
    authRequest<Page<Venue>>('/api/admin/venues?' + new URLSearchParams({ q: query, page: String(page), archived: String(archived) }), { signal }),
  saveVenue: (payload: VenueInput, id?: number) =>
    authRequest<Venue>('/api/admin/venues' + (id ? '/' + id : ''), jsonBody(id ? 'PUT' : 'POST', payload)),
  importVenues: (payload: unknown) => authRequest<{ count: number }>('/api/admin/venues/import', jsonBody('POST', payload)),
  equipment: (signal?: AbortSignal) => authRequest<Equipment[]>('/api/admin/equipment', { signal }),
  saveEquipment: (payload: {code: string; name: string}, editing: boolean) =>
    authRequest<Equipment>('/api/admin/equipment' + (editing ? '/' + payload.code : ''), jsonBody(editing ? 'PUT' : 'POST', payload)),
  exercises: (signal?: AbortSignal) => authRequest<Exercises>('/api/admin/exercises', { signal }),
  saveExercise: (payload: ExerciseInput, editing: boolean) =>
    authRequest('/api/admin/exercises' + (editing ? '/' + payload.id : ''), jsonBody(editing ? 'PUT' : 'POST', payload)),
  archive: (resource: 'venues' | 'equipment' | 'exercises', id: string | number) =>
    authRequest<void>('/api/admin/' + resource + '/' + encodeURIComponent(id), { method: 'DELETE' }),
  reports: (status: ReportStatus, page: number, signal?: AbortSignal) =>
    authRequest<Page<Report>>('/api/admin/reports?status=' + status + '&page=' + page, { signal }),
  decide: (id: number, decision: 'approved' | 'rejected', note: string, remainingQuantity: number | null) =>
    authRequest('/api/admin/reports/' + id + '/decision', jsonBody('POST', { decision, note, remaining_quantity: remainingQuantity })),
  audit: (page: number, signal?: AbortSignal) => authRequest<Page<AuditEntry>>('/api/admin/audit?page=' + page, { signal }),
  stats: (start: string, end: string, signal?: AbortSignal) =>
    authRequest<Stats>('/api/stats?' + new URLSearchParams({ start, end }), { signal }),
};
