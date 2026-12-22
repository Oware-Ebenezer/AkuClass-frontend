import { useState } from 'react';
import { ApiError } from '../services/apiClient';

/**
 * Runs a save and keeps what a form shows: busy, a message per field (contract §4.5) and a general message.
 * `shown` names the fields that can show their own message; a problem with any other field goes in the general one.
 */
export function useSave(shown: string[] = []) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const save = async (work: () => Promise<void>) => {
    setSaving(true); setError(null); setFields({});
    try {
      await work();
    } catch (e) {
      if (!(e instanceof ApiError)) return setError('Unable to save. Please try again.');
      const own = e.details.filter((d) => d.field && shown.includes(d.field));
      setFields(Object.fromEntries(own.map((d) => [d.field, d.message])));
      setError(own.length ? e.details.filter((d) => !own.includes(d)).map((d) => d.message).join(' ') || null : e.message);
    } finally {
      setSaving(false);
    }
  };
  return { saving, error, fields, save, setError, setFields };
}
