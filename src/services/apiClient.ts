import type { ApiErrorBody, ApiResponse, FieldError, PaginatedResponse } from '../types/api';

// Sample data exists only in development. In a production build this is always false, whatever .env says,
// so a school can never be shown sample records, and the build leaves the sample data out.
export const USE_FIXTURES = import.meta.env.DEV && import.meta.env.VITE_USE_FIXTURES === 'true';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export type ApiErrorKind =
  | 'network' | 'unauthenticated' | 'forbidden' | 'not_found'
  | 'conflict' | 'validation' | 'server' | 'unknown';

const kindByStatus = (status: number): ApiErrorKind =>
  status === 401 ? 'unauthenticated' : status === 403 ? 'forbidden' : status === 404 ? 'not_found'
  : status === 409 ? 'conflict' : status === 400 || status === 422 ? 'validation'
  : status >= 500 ? 'server' : 'unknown';

const fallbackMessage: Record<ApiErrorKind, string> = {
  network: 'Unable to reach the server. Check your connection and try again.',
  unauthenticated: 'Your session has expired. Please sign in again.',
  forbidden: 'You do not have permission to do this.',
  not_found: 'The requested item was not found.',
  conflict: 'This change conflicts with existing data.',
  validation: 'Some of the information provided is not valid.',
  server: 'Something went wrong on our side. Please try again.',
  unknown: 'Something went wrong. Please try again.',
};

// Fields are declared explicitly: the build forbids constructor parameter properties (erasableSyntaxOnly).
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number;
  readonly code: string;
  readonly details: FieldError[];
  readonly retryAfter: number | null; // seconds, from a 429

  constructor(kind: ApiErrorKind, status = 0, code = 'UNKNOWN', message?: string, details: FieldError[] = [], retryAfter: number | null = null, requestId: string | null = null) {
    // The reference lets whoever reads the audit log find this exact failure (contract §3.7).
    super((message || fallbackMessage[kind]) + (kind === 'server' && requestId ? ` Reference: ${requestId}` : ''));
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfter = retryAfter;
  }
}

// The access token lives in memory only (contract §6.10). A reload loses it, and the refresh cookie,
// which scripts cannot read, gets a new one.
let accessToken: string | null = null;
// Changes at every sign-in and sign-out, so an answer that belongs to an earlier session is ignored.
let generation = 0;

interface SessionHandlers { onEnded: () => void; onPasswordChangeRequired: () => void; }
let handlers: SessionHandlers | null = null;
export const setSessionHandlers = (h: SessionHandlers | null) => { handlers = h; };

export function forgetToken() { generation++; accessToken = null; unconfirmed.clear(); }

// A POST whose answer never arrived may still have been saved. The same request sent again carries the same key, so the
// backend returns the first result instead of saving twice (contract §3.6). Kept in memory until it succeeds.
const unconfirmed = new Map<string, string>();
// These need no key: a repeat is harmless, and a stored answer would hold a password.
const NO_KEY = /^\/(auth|files)\b|\/reset-password$/;
// Not randomUUID: that is missing when a phone opens the development server over plain http.
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

const CSV = 'text/csv';

async function request(path: string, init: RequestInit, token: string | null): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      // Only the auth endpoints use the cookie.
      credentials: path.startsWith('/auth/') ? 'include' : 'omit',
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
    });
  } catch {
    throw new ApiError('network');
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    const wait = Number(res.headers.get('Retry-After'));
    throw new ApiError(kindByStatus(res.status), res.status, body?.error?.code, body?.error?.message, body?.error?.details, wait > 0 ? wait : null, res.headers.get('X-Request-ID'));
  }
  if (res.status === 204) return undefined;
  // As a blob, because reading it as text would drop the mark Excel needs to show accented letters.
  if (new Headers(init.headers).get('Accept') === CSV) return res.blob();
  return res.json();
}

// Sign-in, refresh and sign-out all change the cookie, so they run one at a time. Otherwise a slow
// answer from the old session could replace the cookie of the new one.
let lastCookieCall: Promise<unknown> = Promise.resolve();
function cookieCall<T>(run: () => Promise<T>): Promise<T> {
  const next = lastCookieCall.then(run);
  lastCookieCall = next.catch(() => undefined);
  return next;
}
const COOKIE_CALL_TIMEOUT = 20_000; // one that never answers must not block the next
const postCookie = (path: string, body?: unknown) => request(path, {
  method: 'POST',
  signal: AbortSignal.timeout(COOKIE_CALL_TIMEOUT),
  ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
}, null);

interface TokenResponse { access_token: string; token_type: string; expires_in: number; }

export const login = (loginName: string, password: string) => cookieCall(async () => {
  const { data } = (await postCookie('/auth/login', { login: loginName, password })) as ApiResponse<TokenResponse>;
  generation++;
  accessToken = data.access_token;
});

export const logout = () => { forgetToken(); return cookieCall(() => postCookie('/auth/logout')); };

let refreshing: { generation: number; done: Promise<void> } | null = null;
/** Gets a new access token from the refresh cookie. Calls made at the same time share one request. */
export function refreshSession(): Promise<void> {
  if (refreshing?.generation === generation) return refreshing.done;
  const started = generation;
  const check = () => { if (started !== generation) throw new ApiError('unauthenticated'); };
  const current = {
    generation: started,
    done: cookieCall(async () => {
      check();
      const { data } = (await postCookie('/auth/refresh')) as ApiResponse<TokenResponse>;
      check();
      accessToken = data.access_token;
    }).finally(() => { if (refreshing === current) refreshing = null; }),
  };
  refreshing = current;
  return current.done;
}

interface RequestOptions {
  /** Automatic requests must not keep an unattended session alive, so they never start a refresh (§6.10). */
  background?: boolean;
}

async function send(path: string, init: RequestInit = {}, { background = false }: RequestOptions = {}): Promise<unknown> {
  const started = generation;
  const token = accessToken;
  const fail = (e: unknown): never => {
    if (e instanceof ApiError && started === generation) {
      if (e.kind === 'unauthenticated') { forgetToken(); handlers?.onEnded(); }
      else if (e.code === 'PASSWORD_CHANGE_REQUIRED') handlers?.onPasswordChangeRequired();
    }
    throw e;
  };

  try {
    return await request(path, init, token);
  } catch (e) {
    if (!(e instanceof ApiError) || e.code !== 'TOKEN_EXPIRED') return fail(e);
    if (started !== generation || (background && !refreshing)) throw e;
    try {
      // Another request may already have fetched a new token while this one was waiting.
      if (accessToken === token) await refreshSession();
      return await request(path, init, accessToken);
    } catch (again) {
      return fail(again);
    }
  }
}

export const apiGet = async <T>(path: string, options?: RequestOptions) => ((await send(path, {}, options)) as ApiResponse<T>).data;
export const apiGetPage = async <T>(path: string) => (await send(path)) as PaginatedResponse<T>;
export const apiGetCsv = async (path: string) => (await send(path, { headers: { Accept: CSV } })) as Blob;
export const apiPatch = async <T>(path: string, body: unknown) =>
  ((await send(path, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })) as ApiResponse<T> | undefined)?.data as T;
export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const json = JSON.stringify(body);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const request = `${path} ${json}`;
  if (!NO_KEY.test(path)) {
    headers['Idempotency-Key'] = unconfirmed.get(request) ?? newKey();
    unconfirmed.set(request, headers['Idempotency-Key']);
  }
  const answer = await send(path, { method: 'POST', headers, body: json });
  unconfirmed.delete(request);
  return (answer as ApiResponse<T> | undefined)?.data as T;
}
// For multipart uploads: the browser sets the Content-Type boundary itself.
export const apiPostForm = async <T>(path: string, body: FormData) =>
  ((await send(path, { method: 'POST', body })) as ApiResponse<T>).data;
export const apiDelete = async (path: string) => { await send(path, { method: 'DELETE' }); };
export const apiPut = async <T>(path: string, body: unknown) =>
  ((await send(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })) as ApiResponse<T> | undefined)?.data as T;
