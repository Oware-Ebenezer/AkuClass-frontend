import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../services/apiClient';

interface Settled<T> { loader: unknown; key: unknown; attempt: number; data: T | null; error: ApiError | null; }

/**
 * Runs `loader` (wrap it in useCallback) and again whenever it, `refreshKey` or reload() changes.
 * Only the latest run counts: a slow, older response never replaces a newer one.
 * The previous data stays available while the next run is loading.
 */
export function useAsync<T>(loader: () => Promise<T>, refreshKey: string | number = 0) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T>>({ loader: null, key: null, attempt: -1, data: null, error: null });

  useEffect(() => {
    let current = true;
    const run = { loader, key: refreshKey, attempt };
    loader().then(
      (data) => { if (current) setSettled({ ...run, data, error: null }); },
      (e: unknown) => { if (current) setSettled((s) => ({ ...run, data: s.data, error: e instanceof ApiError ? e : new ApiError('unknown') })); },
    );
    return () => { current = false; };
  }, [loader, refreshKey, attempt]);

  const loading = settled.loader !== loader || settled.key !== refreshKey || settled.attempt !== attempt;
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data: settled.data, error: loading ? null : settled.error, loading, reload };
}
