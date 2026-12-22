import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth';
import { SessionGate } from '../pages/auth/SessionGate';
import { placeOf } from '../pages/auth/returnTo';
import type { CurrentUser } from '../types/auth';

/** Waits for a signed-in user whose password is their own, then shows what `children` picks for them. */
export function Gate({ children }: { children: (me: CurrentUser) => ReactNode }) {
  const { state } = useAuth();
  const location = useLocation();
  if (state.status === 'signed_out') return <Navigate to="/login" replace state={state.keepPlace ? placeOf(location) : null} />;
  if (state.status !== 'signed_in') return <SessionGate state={state} />;
  if (state.me.must_change_password) return <Navigate to="/choose-password" replace state={placeOf(location)} />;
  return children(state.me);
}
