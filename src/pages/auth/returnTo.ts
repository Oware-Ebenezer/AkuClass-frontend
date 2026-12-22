import type { Location } from 'react-router-dom';

// A Super Admin is sent on from here to their own dashboard.
export const HOME = '/app/dashboard';

// The screen the user was on before being sent to sign in. It is kept in router state, never in the
// address, so a link cannot choose where someone lands after signing in.
export interface ReturnState { from?: string; }
export const placeOf = (l: Location): ReturnState => ({ from: l.pathname + l.search });
export const returnTo = (l: Location): string => {
  const from = (l.state as ReturnState | null)?.from;
  return from && /^\/(app|platform)\//.test(from) ? from : HOME;
};
