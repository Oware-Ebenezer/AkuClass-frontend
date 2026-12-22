import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/auth';
import { changePassword } from '../../services/authService';
import { AuthLayout } from './AuthLayout';
import { LINK } from './links';
import { PasswordForm } from './PasswordForm';
import { SessionGate } from './SessionGate';
import { returnTo } from './returnTo';

// Required of every role at the first sign-in with a temporary password (contract §6.9).
export default function ChoosePasswordPage() {
  const { state, signOut, reloadUser } = useAuth();
  const location = useLocation();

  if (state.status === 'signed_out') return <Navigate to="/login" replace />;
  if (state.status !== 'signed_in') return <SessionGate state={state} />;
  if (!state.me.must_change_password) return <Navigate to={returnTo(location)} replace />;

  return (
    <AuthLayout title="Choose a new password" description="You signed in with a temporary password. Choose your own to continue.">
      <PasswordForm current="Temporary password" submit="Save and continue" autoFocus
        onSubmit={async (next, current) => { await changePassword({ current_password: current, new_password: next }); await reloadUser(); }} />
      <p className="mt-4 text-center"><button type="button" className={LINK} onClick={() => void signOut()}>Sign out</button></p>
    </AuthLayout>
  );
}
