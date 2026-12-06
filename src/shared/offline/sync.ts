import { refreshSession } from '@/shared/api/session';
import { editWorkout, getOwner, ownerWorkouts } from './storage';
import { texts } from './texts';

export const syncTag = 'ploshchadka-workouts';
export const syncEvent = 'ploshchadka-workouts-updated';

let running: Promise<boolean> | undefined;

async function submit() {
  const owner = await getOwner();
  if (owner == null) return false;

  const drafts = (await ownerWorkouts(owner)).filter((entry) => entry.pending && !entry.error)
    .sort((a, b) => a.snapshot.started_at.localeCompare(b.snapshot.started_at));
  let sent = false;
  for (const entry of drafts) {
    if (await getOwner() !== owner) break;

    const send = () => fetch('/api/programs/sessions/' + entry.session + '/sync', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry.snapshot),
    });

    let response = await send();
    if (response.status === 401) {
      if (!(await refreshSession()).ok) break;
      response = await send();
    }
    if (response.status === 401 || response.status === 403) break;
    if (response.status >= 500 || response.status === 429) throw new Error(texts.serverVremennoNedostupen);

    const body = await response.json();
    if (response.ok && body.client_uuid === entry.snapshot.client_uuid) {
      await editWorkout(owner, entry.session, (current) => {
        if (current?.snapshot.revision !== entry.snapshot.revision) return current;
        return { ...current, pending: false, error: undefined };
      });
      sent = true;
    } else {
      await editWorkout(owner, entry.session, (current) => {
        if (current?.snapshot.revision !== entry.snapshot.revision) return current;
        return {
          ...current,
          error: typeof body.detail === 'string' ? body.detail : texts.serverNePrinyalTrenirovku,
        };
      });
    }
  }
  return sent;
}

export function flushWorkouts() {
  running ??= (async () => {
    let sent = false;
    while (await submit()) sent = true;
    return sent;
  })().finally(() => { running = undefined; });
  return running;
}

export function requestWorkoutSync() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(syncEvent));
  if (navigator.onLine) {
    void flushWorkouts().then((sent) => {
      window.dispatchEvent(new CustomEvent(syncEvent, { detail: { sent } }));
    }).catch(() => {});
  }
  if ('serviceWorker' in navigator) {
    void navigator.serviceWorker.ready.then((registration) => {
      const background = (registration as ServiceWorkerRegistration & {
        sync?: { register: (tag: string) => Promise<void> };
      }).sync;
      return background?.register(syncTag);
    }).catch(() => {});
  }
}
