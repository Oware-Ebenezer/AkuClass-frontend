import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/auth';
import { changePassword } from '../../services/authService';
import { AuthLayout, Notice } from './AuthLayout';
import { LINK } from './links';
import { PasswordForm } from './PasswordForm';
import { SessionGate } from './SessionGate';
import { HOME } from './returnTo';

// For any signed-in user, whatever their role. School admins also have it in Settings.
export default function ChangePasswordPage() {
  const { state } = useAuth();
  const [done, setDone] = useState(false);

  if (state.status === 'signed_out') return <Navigate to="/login" replace />;
  if (state.status !== 'signed_in') return <SessionGate state={state} />;
  if (state.me.must_change_password) return <Navigate to="/choose-password" replace />;

  return (
    <AuthLayout title="Change your password" description={`You are signed in as ${state.me.display_name}.`}>
      {done && <Notice tone="info">Password changed. You were signed out on your other devices.</Notice>}
      <PasswordForm current="Current password" submit="Change password" autoFocus
        onSubmit={async (next, current) => { setDone(false); await changePassword({ current_password: current, new_password: next }); setDone(true); }} />
      <p className="mt-4 text-center"><Link to={HOME} className={LINK}>Back</Link></p>
    </AuthLayout>
  );
}
