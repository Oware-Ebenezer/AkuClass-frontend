import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../services/apiClient';
import { useAsync } from './useAsync';

const deferred = <T,>() => {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
};

describe('useAsync', () => {
  it('ignores an older response that arrives after a newer one', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const loadFirst = () => first.promise;
    const loadSecond = () => second.promise;
    const { result, rerender } = renderHook(({ load }) => useAsync(load), { initialProps: { load: loadFirst } });
    rerender({ load: loadSecond });
    await act(async () => { second.resolve('JHS 2A'); });
    await act(async () => { first.resolve('JHS 1A'); });
    expect(result.current).toMatchObject({ data: 'JHS 2A', loading: false });
  });

  it('reports an error, then clears it on reload', async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new ApiError('server', 500)).mockResolvedValue('ok');
    const { result } = renderHook(() => useAsync(load));
    await waitFor(() => expect(result.current.error?.kind).toBe('server'));
    act(() => result.current.reload());
    expect(result.current).toMatchObject({ error: null, loading: true });
    await waitFor(() => expect(result.current).toMatchObject({ data: 'ok', loading: false }));
  });

  it('loads again when the refresh key changes, keeping the old data meanwhile', async () => {
    const load = vi.fn(async () => 'x');
    const { result, rerender } = renderHook(({ k }) => useAsync(load, k), { initialProps: { k: 1 } });
    await waitFor(() => expect(result.current.loading).toBe(false));
    rerender({ k: 2 });
    expect(result.current).toMatchObject({ data: 'x', loading: true });
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });
});
