import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { useAuth } from '../../context/auth';
import { ApiError } from '../../services/apiClient';
import { AuthLayout, Notice } from './AuthLayout';
import { LINK } from './links';
import { SessionGate } from './SessionGate';
import { returnTo } from './returnTo';

const INACTIVE = 'This account is not active. Contact your school administrator.';
const INCORRECT = 'The email, username or password is incorrect.';

const nameKey = (login: string) => login.trim().toLowerCase();
function waitText(ms: number) {
  const minutes = Math.ceil(ms / 60_000);
  return `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
}

export default function SignInPage() {
  const { state, signIn, signOut } = useAuth();
  const location = useLocation();
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [missing, setMissing] = useState({ login: false, password: false });
  const [error, setError] = useState<string | null>(null);
  // The attempt limit is per login name, so another name can still be used.
  const [blocked, setBlocked] = useState<{ name: string; until: number } | null>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const loginRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!blocked) return;
    const id = setInterval(() => {
      if (Date.now() >= blocked.until) setBlocked(null);
      else setNow(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [blocked]);

  if (state.status === 'signed_in') return <Navigate to={returnTo(location)} replace />;
  if (state.status !== 'signed_out') return <SessionGate state={state} />;

  const isBlocked = blocked !== null && blocked.name === nameKey(login);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || isBlocked) return;
    const gaps = { login: !login.trim(), password: !password };
    setMissing(gaps);
    setError(null);
    if (gaps.login) return loginRef.current?.focus();
    if (gaps.password) return passwordRef.current?.focus();

    setBusy(true);
    try {
      await signIn(login.trim(), password);
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError('unknown');
      if (e.code === 'TOO_MANY_ATTEMPTS' && e.retryAfter) {
        setNow(Date.now());
        setBlocked({ name: nameKey(login), until: Date.now() + e.retryAfter * 1000 });
      } else {
        setError(
          e.code === 'INVALID_CREDENTIALS' ? INCORRECT
          : e.code === 'ACCOUNT_INACTIVE' ? INACTIVE
          : e.code === 'TOO_MANY_ATTEMPTS' ? 'Too many attempts. Try again in a few minutes.'
          : e.message,
        );
      }
      setPassword('');
      passwordRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const problem = isBlocked ? waitText(blocked.until - now) : error;

  return (
    <AuthLayout title="Welcome back" description="Sign in to your school account.">
      {problem ? <Notice tone="error">{problem}</Notice>
        : state.notice === 'expired' ? <Notice tone="info">You were signed out. Sign in again to continue.</Notice>
        : state.notice === 'sign_out_incomplete' && (
          <Notice tone="error">
            <p>The server could not be reached, so you may still be signed in on this computer.</p>
            <button type="button" className="mt-1 font-semibold underline" onClick={() => void signOut()}>Finish signing out</button>
          </Notice>
        )}
      <form noValidate className="flex flex-col gap-4" onSubmit={submit} aria-busy={busy}>
        <Input
          ref={loginRef} label="Email or username" name="login" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          autoFocus required value={login} readOnly={busy} hint="Students: use the username on your sign-in slip."
          onChange={(e) => { setLogin(e.target.value); setMissing((m) => ({ ...m, login: false })); }}
          error={missing.login ? 'Enter your email or username.' : undefined}
        />
        <PasswordInput
          ref={passwordRef} label="Password" name="password" autoComplete="current-password" required value={password} readOnly={busy}
          onChange={(e) => { setPassword(e.target.value); setMissing((m) => ({ ...m, password: false })); }}
          error={missing.password ? 'Enter your password.' : undefined}
        />
        <Button type="submit" variant="primary" className="mt-2 w-full justify-center disabled:opacity-60" disabled={busy || isBlocked}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-6 text-center"><Link to="/forgot-password" state={{ login: login.trim() }} className={LINK}>Forgot your password?</Link></p>
    </AuthLayout>
  );
}
