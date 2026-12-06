import { useEffect, useState } from 'react';
import { getOwner, ownerWorkouts, syncEvent } from '@/shared/offline';
import styles from './styles/workoutSyncStatus.module.scss';
import { texts } from './texts';

const minSyncStatusMs = 2000;
const pendingMessage = texts.workoutSyncPending;

export function WorkoutSyncStatus() {
  const [message, setMessage] = useState('');

  useEffect(() => {
    let requestId = 0;
    let visibleSince: number | null = null;
    let hideTimer: number | undefined;

    async function refresh() {
      const id = ++requestId;
      try {
        const owner = await getOwner();
        const entries = owner == null ? [] : await ownerWorkouts(owner);
        if (id !== requestId) return;
        window.clearTimeout(hideTimer);

        const pending = entries.filter((item) => item.pending);
        if (pending.length > 0) {
          visibleSince ??= performance.now();
          setMessage(pending.find((item) => item.error)?.error ?? pendingMessage);
        } else if (visibleSince !== null) {
          hideTimer = window.setTimeout(() => {
            visibleSince = null;
            setMessage('');
          }, Math.max(0, minSyncStatusMs - (performance.now() - visibleSince)));
        }
      } catch {
        // A failed read does not mean the queue has drained.
      }
    }

    void refresh();
    window.addEventListener(syncEvent, refresh);
    return () => {
      ++requestId;
      window.clearTimeout(hideTimer);
      window.removeEventListener(syncEvent, refresh);
    };
  }, []);

  return message ? <p className={`small ${styles["workoutSyncStatus"]}`} role="status">{message}</p> : null;
}
