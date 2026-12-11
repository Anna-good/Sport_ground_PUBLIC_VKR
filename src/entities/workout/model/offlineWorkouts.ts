import {
  cache, cached, editWorkout, getOwner, ownerWorkouts, readWorkout, rememberOwner,
  requestWorkoutSync, workoutKey, type StoredWorkout,
} from '@/shared/offline';
import type { PlannedExercise, Programme, WorkoutDetails, WorkoutHistoryEntry } from '../api/programs';
import { texts } from '../texts';

export type OfflineBundle = {
  programme: Programme | null;
  sessions: WorkoutDetails[];
  last_completed_at: string | null;
};

type Snapshot = StoredWorkout['snapshot'] & {
  venue_id: number;
  completed_at: string | null;
  rpe: number | null;
  choices: Record<number, string>;
  sets: WorkoutDetails['sets_done'];
};

type Draft = StoredWorkout & {
  snapshot: Snapshot;
  state: WorkoutDetails;
};

export async function storeOfflineBundle(bundle: OfflineBundle, cards: unknown[]) {
  const owner = bundle.programme?.user_id;
  if (!owner) return;
  await rememberOwner(owner);
  await cache('exercise-cards', cards);
  await cache('programme:' + owner, bundle);
}

async function activeBundle() {
  const owner = await getOwner();
  if (owner == null) return undefined;
  const bundle = await cached<OfflineBundle>('programme:' + owner);
  return bundle ? { owner, bundle } : undefined;
}

export async function offlineProgramme(): Promise<Programme | null | undefined> {
  const active = await activeBundle();
  if (!active?.bundle.programme) return undefined;

  return mergeDrafts(active.bundle.programme);
}

export async function mergeDrafts(programme: Programme) {
  const drafts = await ownerWorkouts(programme.user_id) as Draft[];
  const bySession = new Map(drafts.map((draft) => [draft.session, draft]));
  return {
    ...programme,
    sessions: programme.sessions.map((session) => {
      const draft = bySession.get(String(session.id));
      return draft && (draft.pending || !session.completed_at) ? draft.state : session;
    }),
  };
}

export async function localWorkout(id: string, preferDraft = true): Promise<WorkoutDetails | undefined> {
  const active = await activeBundle();
  if (!active) return undefined;
  const draft = await readWorkout<Draft>(active.owner, id);
  if (draft && (preferDraft || draft.pending)) return draft.state;
  return undefined;
}

export async function cachedWorkout(id: string): Promise<WorkoutDetails | undefined> {
  const active = await activeBundle();
  return active?.bundle.sessions.find((session) => String(session.id) === id);
}

function reduce(item: PlannedExercise): PlannedExercise {
  if (item.sets > 1) return { ...item, sets: item.sets - 1 };
  return {
    ...item,
    target_min: Math.max(1, Math.floor(item.target_min * .75)),
    target_max: Math.max(1, Math.floor(item.target_max * .75)),
  };
}

function snapshot(state: WorkoutDetails, owner: number, revision: number): Snapshot {
  const choices = Object.fromEntries(state.items
    .filter((item) => item.exercise_id !== item.planned_exercise_id)
    .map((item) => [item.position, item.exercise_id]));
  return {
    user_id: owner,
    venue_id: state.venue_id,
    client_uuid: state.client_uuid!,
    revision,
    started_at: state.started_at!,
    completed_at: state.completed_at,
    rpe: state.rpe,
    choices,
    sets: state.sets_done,
  };
}

export async function updateLocalWorkout(
  id: string,
  plan: WorkoutDetails,
  update: (state: WorkoutDetails) => WorkoutDetails,
) {
  const active = await activeBundle();
  if (!active || active.owner !== plan.user_id) throw new Error(texts.snachalaZagruziteProgrammuVSeti);
  const { owner, bundle } = active;
  const started = new Date().toISOString();
  const otherDrafts = await ownerWorkouts(owner) as Draft[];
  const completions = [bundle.last_completed_at, ...otherDrafts.map((entry) => entry.snapshot.completed_at)]
    .filter((value): value is string => Boolean(value)).sort();
  const latestCompletion = completions[completions.length - 1];

  const written = await editWorkout<Draft>(owner, id, (previous) => {
    if (previous?.state.completed_at) return previous;
    let state = previous?.state ?? plan;
    if (!state.started_at) {
      const afterBreak = latestCompletion && Date.parse(started) - Date.parse(latestCompletion) > 14 * 86_400_000;
      state = {
        ...state,
        started_at: started,
        client_uuid: crypto.randomUUID(),
        workout_id: -1, // Локальная сессия до получения серверного ID.
        items: afterBreak ? state.items.map(reduce) : state.items,
      };
    }

    state = update(state);
    return {
      key: workoutKey(owner, id), owner, session: id, pending: true, state,
      snapshot: snapshot(state, owner, (previous?.snapshot.revision ?? plan.offline_revision ?? 0) + 1),
    };
  });
  requestWorkoutSync();
  return written!.state;
}

export function mergeWorkoutHistory(
  confirmed: WorkoutHistoryEntry[],
  local: WorkoutHistoryEntry[],
): WorkoutHistoryEntry[] {
  const sessions = new Map(confirmed.map((entry) => [entry.session_id, entry]));
  for (const entry of local) {
    if (!sessions.has(entry.session_id)) sessions.set(entry.session_id, entry);
  }
  return [...sessions.values()].sort((a, b) =>
    Date.parse(b.completed_at) - Date.parse(a.completed_at) || b.session_id - a.session_id,
  );
}

export async function localWorkoutHistory(owner: number): Promise<WorkoutHistoryEntry[]> {
  const drafts = await ownerWorkouts(owner) as Draft[];
  return drafts.flatMap(({ state, snapshot }) => {
    if (!state?.completed_at || state.rpe == null || !state.sets_done.length) return [];

    const metrics = new Map<string, WorkoutHistoryEntry['metrics'][number]>();
    const items = new Map(state.items.map((item) => [item.position, item]));
    for (const fact of state.sets_done) {
      const exercise = items.get(fact.position);
      if (!exercise || exercise.exercise_id !== fact.exercise_id) continue;
      const previous = metrics.get(fact.exercise_id);
      metrics.set(fact.exercise_id, {
        id: fact.exercise_id,
        name: exercise.name,
        unit: exercise.unit,
        best: Math.max(fact.amount, previous?.best ?? 0),
        volume: fact.amount + (previous?.volume ?? 0),
      });
    }

    return [{
      id: state.workout_id && state.workout_id > 0 ? state.workout_id : -state.id,
      session_id: state.id,
      title: state.title,
      venue_name: state.venue_name,
      completed_at: state.completed_at,
      rpe: state.rpe,
      minutes: Math.max(1, Math.round((Date.parse(state.completed_at) - Date.parse(snapshot.started_at)) / 60_000)),
      pullups: metrics.get('pullups')?.best ?? null,
      metrics: [...metrics.values()],
      onDevice: true,
    }];
  });
}
