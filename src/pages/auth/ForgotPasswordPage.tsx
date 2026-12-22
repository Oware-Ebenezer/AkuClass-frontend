import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ApiError } from '../../services/apiClient';
import { requestPasswordReset } from '../../services/authService';
import { AuthLayout, Notice } from './AuthLayout';
import { LINK } from './links';

// The answer is the same whether or not the account exists, so this page never reveals who has one.
export default function ForgotPasswordPage() {
  const typed = (useLocation().state as { login?: string } | null)?.login ?? '';
  const [login, setLogin] = useState(typed);
  const [missing, setMissing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setProblem(null);
    if (!login.trim()) { setMissing(true); input.current?.focus(); return; }
    setBusy(true);
    try {
      await requestPasswordReset(login.trim());
      setSent(true);
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError('unknown');
      setProblem(e.code === 'TOO_MANY_ATTEMPTS' ? 'Too many requests. Try again in a few minutes.' : e.message);
    } finally {
      setBusy(false);
    }
  };

  const back = <p className="mt-6 text-center"><Link to="/login" className={LINK}>Back to sign in</Link></p>;

  if (sent) {
    return (
      <AuthLayout title="Check your email" description="If this account has an email address, we sent it a link to choose a new password.">
        <Notice tone="info">The link works once, for 30 minutes. If it does not arrive, look in your spam folder.</Notice>
        <p className="text-center text-sm text-charcoal-muted">No email on your account? Ask your school for a new temporary password.</p>
        <p className="mt-6 text-center"><button type="button" className={LINK} onClick={() => setSent(false)}>Use a different email or username</button></p>
        {back}
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Forgot your password?" description="We will email you a link to choose a new one.">
      {problem && <Notice tone="error">{problem}</Notice>}
      <form noValidate className="flex flex-col gap-4" onSubmit={submit} aria-busy={busy}>
        <Input ref={input} label="Email or username" name="login" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          autoFocus required value={login} readOnly={busy} hint="Students without an email: ask your school to reset your password."
          onChange={(e) => { setLogin(e.target.value); setMissing(false); }} error={missing ? 'Enter your email or username.' : undefined} />
        <Button type="submit" variant="primary" className="mt-2 w-full justify-center disabled:opacity-60" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</Button>
      </form>
      {back}
    </AuthLayout>
  );
}
