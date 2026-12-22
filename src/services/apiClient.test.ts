import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiDelete, apiGet, apiPatch, apiPost, forgetToken, login, logout, refreshSession, setSessionHandlers } from './apiClient';

const respond = (status: number, body?: unknown) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status })));
const failure = (p: Promise<unknown>) => p.then(() => { throw new Error('expected a failure'); }, (e: ApiError) => e);

afterEach(() => { vi.unstubAllGlobals(); setSessionHandlers(null); forgetToken(); });

const token = (t: string) => ({ success: true, data: { access_token: t, token_type: 'bearer', expires_in: 900 } });
const err = (code: string) => ({ success: false, error: { code, message: code } });
type Reply = { status: number; body?: unknown };
/** A fake server: `answer` gets the path and the bearer token of each request. */
function serve(answer: (path: string, bearer: string | null) => Reply | Promise<Reply>) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    const path = url.replace('http://api.test/api/v1', '');
    calls.push(path);
    const bearer = (init.headers as Record<string, string>).Authorization?.replace('Bearer ', '') ?? null;
    const { status, body } = await answer(path, bearer);
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  }));
  return calls;
}
async function signedIn(t = 'old') { respond(200, token(t)); await login('a', 'b'); }
const listen = () => { const h = { onEnded: vi.fn(), onPasswordChangeRequired: vi.fn() }; setSessionHandlers(h); return h; };

describe('apiClient', () => {
  it('unwraps data and sends the bearer token, without cookies', async () => {
    await signedIn('abc');
    respond(200, { success: true, data: { id: '1' } });
    expect(await apiGet('/students/1')).toEqual({ id: '1' });
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe('http://api.test/api/v1/students/1');
    expect((init!.headers as Record<string, string>).Authorization).toBe('Bearer abc');
    expect(init!.credentials).toBe('omit');
  });

  it('sends no Authorization header when signed out', async () => {
    respond(200, { success: true, data: null });
    await apiGet('/x');
    expect(vi.mocked(fetch).mock.calls[0][1]!.headers).not.toHaveProperty('Authorization');
  });

  it('ends the session on UNAUTHENTICATED, without trying to refresh', async () => {
    await signedIn();
    const h = listen();
    const calls = serve(() => ({ status: 401, body: err('UNAUTHENTICATED') }));
    expect((await failure(apiGet('/x'))).kind).toBe('unauthenticated');
    expect(calls).toEqual(['/x']);
    expect(h.onEnded).toHaveBeenCalledOnce();
  });

  it('keeps the session on 403', async () => {
    await signedIn('abc');
    const h = listen();
    respond(403);
    expect((await failure(apiGet('/x'))).kind).toBe('forbidden');
    expect(h.onEnded).not.toHaveBeenCalled();
  });

  it('passes field details through', async () => {
    const details = [{ field: 'admission_number', code: 'DUPLICATE', message: 'Already used.' }];
    respond(409, { success: false, error: { code: 'CONFLICT', message: 'In use', details } });
    expect(await failure(apiPost('/students', {}))).toMatchObject({ kind: 'conflict', code: 'CONFLICT', details });
  });

  it('gives a plain message when the error is not JSON', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Bad gateway</html>', { status: 502 })));
    const e = await failure(apiGet('/x'));
    expect(e.kind).toBe('server');
    expect(e.message).not.toContain('html');
  });

  it('reports a lost connection, and accepts 204', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    expect((await failure(apiGet('/x'))).kind).toBe('network');
    respond(204);
    await expect(apiDelete('/x')).resolves.toBeUndefined();
  });
});

describe('repeated requests (contract §3.6)', () => {
  const keys = () => vi.mocked(fetch).mock.calls.map(([, init]) => (init!.headers as Record<string, string>)['Idempotency-Key']);
  /** Answers each request in turn; `null` is a connection lost before the answer came. */
  const answers = (...list: (Reply | null)[]) => vi.stubGlobal('fetch', vi.fn(async () => {
    const next = list.shift();
    if (!next) throw new TypeError('offline');
    return new Response(next.body === undefined ? null : JSON.stringify(next.body), { status: next.status });
  }));
  const ok: Reply = { status: 201, body: { success: true, data: { id: '1' } } };

  it('keep their key until one succeeds, so nothing is saved twice', async () => {
    answers(null, { status: 502 }, ok, ok);
    await failure(apiPost('/assignments', { title: 'A' }));
    await failure(apiPost('/assignments', { title: 'A' }));
    await apiPost('/assignments', { title: 'A' });
    await apiPost('/assignments', { title: 'A' }); // a deliberate second one
    const [first, second, third, fourth] = keys();
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect([second, third]).toEqual([first, first]);
    expect(fourth).not.toBe(first);
  });

  it('get a new key when the details change, and after signing out', async () => {
    answers(null, null, { status: 204 }, null);
    await failure(apiPost('/assignments', { title: 'A' }));
    await failure(apiPost('/assignments', { title: 'B' }));
    await logout();
    await failure(apiPost('/assignments', { title: 'A' }));
    const [a, b, , again] = keys();
    expect(new Set([a, b, again]).size).toBe(3);
  });

  it('keep their key when the token is refreshed in between', async () => {
    await signedIn();
    serve((path, bearer) => (path === '/auth/refresh' ? { status: 200, body: token('new') } : bearer === 'new' ? ok : { status: 401, body: err('TOKEN_EXPIRED') }));
    await apiPost('/classes', {});
    const [before, , after] = keys();
    expect(before).toBeTruthy();
    expect(after).toBe(before);
  });

  it('carry no key where the answer holds a password or a repeat is harmless', async () => {
    answers(ok, ok, ok);
    await apiPost('/students/1/reset-password', {});
    await apiPost('/auth/change-password', {});
    await apiPatch('/students/1', {});
    expect(keys()).toEqual([undefined, undefined, undefined]);
  });
});

it('shows the reference of a server failure, for finding it in the audit log', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500, headers: { 'X-Request-ID': 'req-7' } })));
  expect((await failure(apiPost('/classes', {}))).message).toMatch(/Reference: req-7$/);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(err('CONFLICT')), { status: 409, headers: { 'X-Request-ID': 'req-8' } })));
  expect((await failure(apiPost('/classes', {}))).message).toBe('CONFLICT');
});

describe('tokens (contract §6.10)', () => {
  const expiring = (path: string, bearer: string | null): Reply =>
    path === '/auth/refresh' ? { status: 200, body: token('new') }
    : bearer === 'new' ? { status: 200, body: { success: true, data: path } }
    : { status: 401, body: err('TOKEN_EXPIRED') };

  it('keeps tokens out of browser storage', async () => {
    await signedIn('secret-token');
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('secret-token');
  });

  it('refreshes once for several expired requests, then repeats each', async () => {
    await signedIn();
    const calls = serve(expiring);
    expect(await Promise.all([apiGet('/a'), apiGet('/b'), apiPost('/c', {})])).toEqual(['/a', '/b', '/c']);
    expect(calls.filter((c) => c === '/auth/refresh')).toHaveLength(1);
    expect(calls).toHaveLength(7);
  });

  it('repeats a request only once', async () => {
    await signedIn();
    const calls = serve((path) => (path === '/auth/refresh' ? { status: 200, body: token('new') } : { status: 401, body: err('TOKEN_EXPIRED') }));
    await failure(apiGet('/a'));
    expect(calls).toEqual(['/a', '/auth/refresh', '/a']);
  });

  it('ends the session once when the refresh is refused', async () => {
    await signedIn();
    const h = listen();
    serve((path) => ({ status: 401, body: err(path === '/auth/refresh' ? 'SESSION_EXPIRED' : 'TOKEN_EXPIRED') }));
    await Promise.all([failure(apiGet('/a')), failure(apiGet('/b'))]);
    expect(h.onEnded).toHaveBeenCalledOnce();
  });

  it('does not sign out when the connection drops during a refresh', async () => {
    await signedIn();
    const h = listen();
    serve((path) => { if (path === '/auth/refresh') throw new TypeError('offline'); return { status: 401, body: err('TOKEN_EXPIRED') }; });
    expect((await failure(apiGet('/a'))).kind).toBe('network');
    expect(h.onEnded).not.toHaveBeenCalled();
  });

  it('never refreshes for a background request', async () => {
    await signedIn();
    const h = listen();
    const calls = serve(expiring);
    await failure(apiGet('/count', { background: true }));
    expect(calls).toEqual(['/count']);
    expect(h.onEnded).not.toHaveBeenCalled();
  });

  it('drops a refresh that finishes after sign-out, and signs out after it', async () => {
    await signedIn();
    let release = () => {};
    const held = new Promise<void>((r) => { release = r; });
    const calls = serve(async (path) => {
      if (path === '/auth/refresh') { await held; return { status: 200, body: token('late') }; }
      return { status: 204 };
    });
    const refresh = failure(refreshSession());
    await vi.waitFor(() => expect(calls).toEqual(['/auth/refresh']));
    const out = logout();
    release();
    await Promise.all([refresh, out]);
    expect(calls).toEqual(['/auth/refresh', '/auth/logout']);
    respond(200, { success: true, data: null });
    await apiGet('/x');
    expect(vi.mocked(fetch).mock.calls[0][1]!.headers).not.toHaveProperty('Authorization');
  });

  it('reports that the password must be changed', async () => {
    await signedIn();
    const h = listen();
    respond(403, err('PASSWORD_CHANGE_REQUIRED'));
    await failure(apiGet('/x'));
    expect(h.onPasswordChangeRequired).toHaveBeenCalledOnce();
  });
});
