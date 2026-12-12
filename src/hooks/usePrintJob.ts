import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../services/apiClient';

type Job<T> = { status: 'loading' } | { status: 'ready'; data: T };

// While a job is ready, <body> carries this class and only the print document is printed.
export const PRINTING_CLASS = 'printing-document';

/**
 * Loads the data for a printout, renders it (the caller shows `data` in a PrintDocument),
 * opens the browser's print dialog, and clears everything once the dialog closes.
 */
export function usePrintJob<T>() {
  const [job, setJob] = useState<Job<T> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async (load: () => Promise<T>) => {
    setError(null);
    setJob({ status: 'loading' });
    try {
      setJob({ status: 'ready', data: await load() });
    } catch (e) {
      setJob(null);
      setError(e instanceof ApiError ? e.message : 'Unable to prepare the printout. Please try again.');
    }
  }, []);

  useEffect(() => {
    if (job?.status !== 'ready') return;
    const { body } = document;
    body.classList.add(PRINTING_CLASS);
    const done = () => setJob(null);
    window.addEventListener('afterprint', done);
    // Wait one frame so the document is in the page before the dialog snapshots it.
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
      body.classList.remove(PRINTING_CLASS);
    };
  }, [job]);

  return { start, data: job?.status === 'ready' ? job.data : null, preparing: job?.status === 'loading', error };
}
