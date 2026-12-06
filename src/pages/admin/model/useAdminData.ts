import { useEffect, useState } from 'react';
import { texts } from '../texts';

export function useAdminData<T>(fetcher: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setData(undefined);
    fetcher(controller.signal).then((result) => {
      if (!controller.signal.aborted) setData(result);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : texts.neUdalosZagruzitDannye);
    });
    return () => controller.abort();
  }, [fetcher, revision]);

  return { data, error, reload: () => setRevision((previous) => previous + 1) };
}
