import { Button } from '../../components/ui/Button';
import { ErrorState } from '../../components/ui/ErrorState';
import { useAuth, type AuthState } from '../../context/auth';

interface GateProps { error: string | null; onRetry: () => void; onSignOut: () => void; }

/** The whole page before any screen can open. */
export const GateScreen = ({ error, onRetry, onSignOut }: GateProps) => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6">
    <p className="text-[28px] leading-9 font-bold tracking-tight text-teal">AkuClass</p>
    {error === null ? <p role="status" className="mt-2 text-charcoal-muted">Opening…</p> : (
      <>
        <ErrorState title="AkuClass could not open" message={error} onRetry={onRetry} />
        <Button onClick={onSignOut}>Sign out</Button>
      </>
    )}
  </div>
);

// Shown while the app finds out who is signed in, or when it cannot.
export function SessionGate({ state }: { state: Extract<AuthState, { status: 'loading' | 'unreachable' }> }) {
  const { retry, signOut } = useAuth();
  return <GateScreen error={state.status === 'loading' ? null : state.message} onRetry={retry} onSignOut={() => void signOut()} />;
}
