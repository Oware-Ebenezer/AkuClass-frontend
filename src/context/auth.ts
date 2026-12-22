import { createContext, useContext } from 'react';
import type { CurrentUser } from '../types/auth';

export type AuthState =
  | { status: 'loading' }
  // The server could not say who is signed in, for example with no connection.
  | { status: 'unreachable'; message: string }
  // keepPlace: whether signing in should return to the same screen. Not after a deliberate sign-out,
  // because the next person at a shared computer may be someone else.
  | { status: 'signed_out'; notice: 'expired' | 'sign_out_incomplete' | null; keepPlace: boolean }
  | { status: 'signed_in'; me: CurrentUser };

export interface Auth {
  state: AuthState;
  signIn: (login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
  /** Reads /auth/me again, after the user changed something about their account. */
  reloadUser: () => Promise<void>;
}

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider.');
  return auth;
}
