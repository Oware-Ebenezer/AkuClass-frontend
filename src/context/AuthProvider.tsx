import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiError, forgetToken, setSessionHandlers } from '../services/apiClient';
import * as authService from '../services/authService';
import { AuthContext, type Auth, type AuthState } from './auth';

// Tabs share the refresh cookie, so they must agree on who is signed in.
type TabMessage = { type: 'signed_out' } | { type: 'signed_in'; userId: string };
const CHANNEL = 'akuclass.auth';

const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : new ApiError('unknown').message);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading' });
  const channel = useRef<BroadcastChannel | null>(null);
  const userId = useRef<string | null>(null);
  // Counts the changes of session. A result from an earlier one is dropped.
  const run = useRef(0);

  const apply = useCallback((next: AuthState) => {
    userId.current = next.status === 'signed_in' ? next.me.id : null;
    setState(next);
  }, []);

  const loadUser = useCallback(async (mine: number) => {
    try {
      const me = await authService.getCurrentUser();
      if (mine === run.current) apply({ status: 'signed_in', me });
    } catch (e) {
      if (mine !== run.current) return;
      apply(e instanceof ApiError && e.kind === 'unauthenticated'
        ? { status: 'signed_out', notice: null, keepPlace: true }
        : { status: 'unreachable', message: messageOf(e) });
    }
  }, [apply]);

  const finishSignOut = useCallback(async (mine: number) => {
    try {
      await authService.signOut();
      if (mine === run.current) apply({ status: 'signed_out', notice: null, keepPlace: false });
    } catch {
      if (mine === run.current) apply({ status: 'signed_out', notice: 'sign_out_incomplete', keepPlace: false });
    }
  }, [apply]);

  const restore = useCallback(async () => {
    const mine = ++run.current;
    if (authService.isSignOutPending()) return finishSignOut(mine);
    try {
      await authService.restoreSession();
    } catch (e) {
      if (mine !== run.current) return;
      apply(e instanceof ApiError && e.kind === 'unauthenticated'
        ? { status: 'signed_out', notice: null, keepPlace: true }
        : { status: 'unreachable', message: messageOf(e) });
      return;
    }
    if (mine === run.current) await loadUser(mine);
  }, [apply, finishSignOut, loadUser]);

  useEffect(() => {
    const runs = run;
    setSessionHandlers({
      onEnded: () => { run.current++; apply({ status: 'signed_out', notice: 'expired', keepPlace: true }); },
      onPasswordChangeRequired: () => { void loadUser(run.current); },
    });
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel(CHANNEL);
      channel.current.onmessage = ({ data }: MessageEvent<TabMessage>) => {
        if (data.type === 'signed_in' && data.userId === userId.current) return;
        forgetToken();
        if (data.type === 'signed_out') {
          run.current++;
          apply({ status: 'signed_out', notice: null, keepPlace: false });
        } else {
          apply({ status: 'loading' });
          void restore();
        }
      };
    }
    void restore();
    return () => {
      runs.current++;
      setSessionHandlers(null);
      channel.current?.close();
      channel.current = null;
    };
  }, [apply, loadUser, restore]);

  const auth = useMemo<Auth>(() => {
    const tell = (message: TabMessage) => channel.current?.postMessage(message);
    return {
      state,
      signIn: async (login, password) => {
        await authService.signIn(login, password);
        await loadUser(++run.current);
        if (userId.current) tell({ type: 'signed_in', userId: userId.current });
      },
      signOut: async () => {
        const mine = ++run.current;
        // Clear the screen first: the server may be slow to answer.
        apply({ status: 'signed_out', notice: null, keepPlace: false });
        tell({ type: 'signed_out' });
        await finishSignOut(mine);
      },
      retry: () => { apply({ status: 'loading' }); void restore(); },
      reloadUser: () => loadUser(run.current),
    };
  }, [state, apply, finishSignOut, loadUser, restore]);

  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}
