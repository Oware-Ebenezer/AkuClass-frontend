import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth';
import { ApiError } from '../../services/apiClient';
import { resetPassword } from '../../services/authService';
import { AuthLayout, Notice } from './AuthLayout';
import { LINK, LINK_BUTTON } from './links';
import { PasswordForm } from './PasswordForm';

/** Opened from the emailed link: /reset-password#token=… The part after # is never sent to a server. */
export default function ResetPasswordPage() {
  const { state, signOut } = useAuth();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => new URLSearchParams(hash.slice(1)).get('token'));
  const [step, setStep] = useState<'form' | 'refused' | 'done'>(token ? 'form' : 'refused');

  // Take the token out of the address bar and the browser's history as soon as it has been read.
  useEffect(() => { if (hash) void navigate('/reset-password', { replace: true }); }, [hash, navigate]);

  if (step === 'done') {
    return (
      <AuthLayout title="Password changed" description="Sign in with your new password.">
        <Notice tone="info">You were signed out on all your devices.</Notice>
        <Link to="/login" className={LINK_BUTTON}>Go to sign in</Link>
      </AuthLayout>
    );
  }
  if (step === 'refused' || !token) {
    return (
      <AuthLayout title="This link does not work" description="It has expired, was already used, or is incomplete.">
        <Link to="/forgot-password" className={LINK_BUTTON}>Get a new link</Link>
        <p className="mt-6 text-center"><Link to="/login" className={LINK}>Back to sign in</Link></p>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Choose a new password" description="It replaces the password you forgot.">
      <PasswordForm submit="Save new password" autoFocus
        onSubmit={async (next) => {
          try {
            await resetPassword({ token, new_password: next });
          } catch (e) {
            if (e instanceof ApiError && e.code === 'RESET_LINK_INVALID') return setStep('refused');
            throw e;
          }
          setStep('done');
          // The server ended every session, including one open in this browser.
          if (state.status === 'signed_in') await signOut();
        }} />
    </AuthLayout>
  );
}
