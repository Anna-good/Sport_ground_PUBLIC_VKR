import { localCalendarDate } from '@/shared/lib';
import { refreshSession } from '@/shared/api/session';
import { cache, cached, getOwner } from '@/shared/offline';
import {
  cachedWorkout, localWorkout, localWorkoutHistory, mergeDrafts, mergeWorkoutHistory, offlineProgramme,
  storeOfflineBundle, updateLocalWorkout, type OfflineBundle,
} from '../model/offlineWorkouts';
import { texts } from '../texts';

export type PlannedExercise = {
  position: number;
  exercise_id: string;
  planned_exercise_id: string;
  name: string;
  pattern: string;
  unit: 'seconds' | 'reps';
  sets: number;
  target_min: number;
  target_max: number;
  rest_seconds: number;
  load_kg: number | null;
  adjustable_load: boolean;
};

export type PlannedSession = {
  id: number;
  week: number;
  venue_id: number;
  day: number;
  scheduled_on: string;
  title: string;
  venue_name: string;
  estimated_seconds: number;
  warnings: string[];
  items: PlannedExercise[];
  workout_id: number | null;
  completed_at: string | null;
};

export type Programme = {
  id: number;
  user_id: number;
  venue_id: number;
  venue_name: string;
  sessions: PlannedSession[];
};

export type WorkoutDetails = PlannedSession & {
  user_id: number;
  rpe: number | null;
  client_uuid: string | null;
  started_at: string | null;
  offline_revision: number | null;
  rest_until?: number | null;
  sets_done: { position: number; set_number: number; exercise_id: string; amount: number; load_kg?: number | null }[];
  alternatives: Record<number, { id: string; name: string; adjustable_load: boolean }[]>;
};

export class ProgrammeRequestError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const send = () => fetch('/api/programs' + path, { ...options, credentials: 'same-origin' });
  let response = await send();
  if (response.status === 401) {
    const renewed = await refreshSession();
    if (renewed.ok) response = await send();
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ProgrammeRequestError(
      response.status,
      typeof body?.detail === 'string' ? body.detail : texts.neUdalosVypolnitZapros,
    );
  }
  return response.json();
}

function json(method: 'POST' | 'PUT', body: object, calendarDate?: string): RequestInit {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (calendarDate) headers.set('X-Local-Date', calendarDate);
  return { method, headers, body: JSON.stringify(body) };
}

function canFallback(error: unknown) {
  return error instanceof TypeError || (error instanceof ProgrammeRequestError && error.status >= 500);
}

export async function getCurrentProgramme(signal?: AbortSignal): Promise<Programme | null> {
  try {
    const programme = await request<Programme | null>('/current', { signal });
    if (!programme) return null;
    return await mergeDrafts(programme).catch(() => programme);
  } catch (error) {
    if (!canFallback(error)) throw error;
    const programme = await offlineProgramme();
    if (programme === undefined) throw new Error(texts.netSokhranyonnoyProgrammyOtkroyteEyoOdin);
    return programme;
  }
}

export async function prepareTrainingOffline(signal?: AbortSignal) {
  const bundle = await request<OfflineBundle>('/offline', { signal });
  if (!bundle.programme) return false;
  const response = await fetch('/api/exercises', { signal });
  if (!response.ok) throw new Error(texts.neUdalosSokhranitKartochkiUprazhneniy);
  await storeOfflineBundle(bundle, await response.json());
  return true;
}
export const createProgramme = (venueId: number) => request<Programme>('', json('POST', { venue_id: venueId }, localCalendarDate()));
export const changeProgrammeVenue = (id: number, venueId: number) =>
  request<{ program: Programme; changes: string[] }>('/' + id + '/change-venue', json('POST', { venue_id: venueId }, localCalendarDate()));
export async function getWorkout(id: string, signal?: AbortSignal) {
  const local = await localWorkout(id, false).catch(() => undefined);
  if (local) return local;
  try {
    return await request<WorkoutDetails>('/sessions/' + id, { signal });
  } catch (error) {
    if (!canFallback(error)) throw error;
    const saved = await localWorkout(id) ?? await cachedWorkout(id);
    if (saved) return saved;
    throw new Error(texts.zanyatieNeZagruzhenoDlyaOflaynRezhima);
  }
}

async function writeWorkout(id: string, edit: (state: WorkoutDetails) => WorkoutDetails) {
  let planned = await localWorkout(id);
  if (!planned) {
    try {
      await prepareTrainingOffline();
    } catch (error) {
      if (!canFallback(error)) throw error;
    }
    planned = await cachedWorkout(id) ?? await getWorkout(id);
  }
  return updateLocalWorkout(id, planned, edit);
}

export const startWorkout = (id: string) => writeWorkout(id, (state) => state);
export const saveWorkoutSet = (id: string, position: number, setNumber: number, amount: number, loadKg?: number) =>
  writeWorkout(id, (state) => {
    const item = state.items.find((entry) => entry.position === position);
    if (!item || setNumber > item.sets) throw new Error(texts.podkhodNeVkhoditVZanyatie);
    const sets = state.sets_done.filter((fact) => fact.position !== position || fact.set_number !== setNumber);
    sets.push({ position, set_number: setNumber, amount, exercise_id: item.exercise_id, load_kg: loadKg });
    const needsRest = sets.filter((fact) => fact.position === position).length < item.sets;
    return { ...state, sets_done: sets, rest_until: needsRest && item.rest_seconds ? Date.now() + item.rest_seconds * 1000 : null };
  });
export const swapWorkoutExercise = (id: string, position: number, exerciseId: string) =>
  writeWorkout(id, (state) => {
    const choice = state.alternatives[position]?.find((entry) => entry.id === exerciseId);
    if (!choice || state.sets_done.some((fact) => fact.position === position)) {
      throw new Error(texts.uprazhnenieNedostupnoDlyaZameny);
    }
    return {
      ...state,
      items: state.items.map((item) => item.position === position ? {
        ...item, exercise_id: exerciseId, name: choice.name, load_kg: null, adjustable_load: choice.adjustable_load,
      } : item),
    };
  });
export const finishWorkout = (id: string, rpe: number) =>
  writeWorkout(id, (state) => {
    if (!state.sets_done.length) throw new Error(texts.otmetteKhotyaByOdinPodkhod);
    return { ...state, rpe, completed_at: new Date().toISOString(), rest_until: null };
  });
export const skipWorkoutRest = (id: string) => writeWorkout(id, (state) => ({ ...state, rest_until: null }));

export function exerciseTarget(item: PlannedExercise) {
  const value = item.target_min === item.target_max
    ? String(item.target_min) : item.target_min + '–' + item.target_max;
  return value + (item.unit === 'seconds' ? texts.s : texts.povt);
}

export type WorkoutHistoryEntry = {
  id: number;
  session_id: number;
  title: string;
  venue_name: string;
  completed_at: string;
  rpe: number;
  minutes: number;
  pullups: number | null;
  onDevice?: boolean;
  metrics: { id: string; name: string; unit: 'seconds' | 'reps'; best: number; volume: number }[];
};
export { mergeWorkoutHistory };

export async function getLocalWorkoutHistory(): Promise<WorkoutHistoryEntry[] | undefined> {
  const owner = await getOwner().catch(() => null);
  if (owner == null) return undefined;

  const [history, drafts] = await Promise.all([
    cached<WorkoutHistoryEntry[]>('history:' + owner).catch(() => undefined),
    localWorkoutHistory(owner).catch(() => []),
  ]);
  if (await getOwner().catch(() => null) !== owner || (!history && !drafts.length)) return undefined;
  return mergeWorkoutHistory(history ?? [], drafts);
}

export async function getWorkoutHistory(signal?: AbortSignal): Promise<WorkoutHistoryEntry[]> {
  const owner = await getOwner().catch(() => null);
  try {
    const history = await request<WorkoutHistoryEntry[]>('/history', { signal, cache: 'no-store' });
    if (owner == null || await getOwner().catch(() => null) !== owner) return history;

    const drafts = await localWorkoutHistory(owner).catch(() => []);
    await cache('history:' + owner, history).catch(() => {});
    return mergeWorkoutHistory(history, drafts);
  } catch (error) {
    if (owner == null || !canFallback(error)) throw error;
    return await getLocalWorkoutHistory() ?? [];
  }
}
