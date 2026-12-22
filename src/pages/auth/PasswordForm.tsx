import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { ApiError } from '../../services/apiClient';
import { MIN_PASSWORD_LENGTH } from '../../types/auth';
import { Notice } from './AuthLayout';

type Field = 'current' | 'next' | 'confirm';
type Values = Record<Field, string>;
type Errors = Partial<Values>;
const EMPTY: Values = { current: '', next: '', confirm: '' };

interface Props {
  /** What the password being replaced is called, e.g. "Temporary password". Left out when a reset link proves who they are. */
  current?: string;
  submit: string;
  /** Rejects with the backend's reason. The fields are cleared when it succeeds. */
  onSubmit: (next: string, current: string) => Promise<void>;
  autoFocus?: boolean;
}

/** Choosing a new password: at the first sign-in, in settings, and from a reset link (contract §6.6, §6.9). */
export function PasswordForm({ current, submit, onSubmit, autoFocus }: Props) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const currentName = current?.toLowerCase();

  const check = (): Errors => {
    const found: Errors = {};
    if (current && !values.current) found.current = `Enter your ${currentName}.`;
    if (values.next.length < MIN_PASSWORD_LENGTH) found.next = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    else if (current && values.next === values.current) found.next = `Choose a password different from your ${currentName}.`;
    if (!values.confirm) found.confirm = 'Enter the new password again.';
    else if (values.confirm !== values.next) found.confirm = 'The passwords do not match.';
    return found;
  };

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const show = (found: Errors) => {
      setErrors(found);
      const first = (['current', 'next', 'confirm'] as const).find((f) => found[f]);
      if (first) (form.elements.namedItem(first) as HTMLInputElement).focus();
      return Boolean(first);
    };
    setProblem(null);
    if (show(check())) return;

    setBusy(true);
    try {
      await onSubmit(values.next, values.current);
      setValues(EMPTY);
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError('unknown');
      const next = e.details.find((d) => d.field === 'new_password');
      const wrong = Boolean(current) && e.details.some((d) => d.field === 'current_password');
      if (!show({ current: wrong ? `Your ${currentName} is incorrect.` : undefined, next: next?.message })) setProblem(e.message);
    } finally {
      setBusy(false);
    }
  };

  const field = (name: Field) => ({
    name, required: true, readOnly: busy, value: values[name], error: errors[name],
    onChange: (e: { target: { value: string } }) => { setValues((v) => ({ ...v, [name]: e.target.value })); setErrors((x) => ({ ...x, [name]: undefined })); },
  });

  return (
    <>
      {problem && <Notice tone="error">{problem}</Notice>}
      <form noValidate className="flex flex-col gap-4" onSubmit={send} aria-busy={busy}>
        {current && <PasswordInput label={current} autoComplete="current-password" autoFocus={autoFocus} {...field('current')} />}
        <PasswordInput label="New password" autoComplete="new-password" autoFocus={autoFocus && !current} hint={`At least ${MIN_PASSWORD_LENGTH} characters`} {...field('next')} />
        <PasswordInput label="Confirm new password" autoComplete="new-password" {...field('confirm')} />
        <Button type="submit" variant="primary" className="mt-2 w-full justify-center disabled:opacity-60" disabled={busy}>{busy ? 'Saving…' : submit}</Button>
      </form>
    </>
  );
}
