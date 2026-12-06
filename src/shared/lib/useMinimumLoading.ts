import { useEffect, useRef, useState } from 'react';

export const minimumLoadingMs = 3000;

export function useMinimumLoading(pending: boolean) {
  const startedAt = useRef<number | null>(null);
  const [held, setHeld] = useState(pending);

  useEffect(() => {
    if (pending) {
      startedAt.current ??= performance.now();
      setHeld(true);
      return;
    }

    if (startedAt.current === null) return;
    const remaining = minimumLoadingMs - (performance.now() - startedAt.current);
    function release() {
      startedAt.current = null;
      setHeld(false);
    }
    if (remaining <= 0) {
      release();
      return;
    }
    const timer = window.setTimeout(release, Math.ceil(remaining));
    return () => window.clearTimeout(timer);
  }, [pending]);

  return pending || held;
}
