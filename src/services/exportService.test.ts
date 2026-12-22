import { afterEach, expect, it, vi } from 'vitest';
import { exportCsv } from './exportService';
import { forgetToken } from './apiClient';
import { saveFile } from '../utils/saveFile';

vi.mock('../utils/saveFile', () => ({ saveFile: vi.fn() }));
afterEach(() => { vi.unstubAllGlobals(); forgetToken(); vi.mocked(saveFile).mockClear(); });

it('asks for the whole filtered list as CSV and saves it unchanged', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('\uFEFFName\r\nNkɛtia\r\n')));
  await exportCsv('/students', { page: 3, page_size: 10, division: 'JHS', search: undefined }, 'Students JHS 1A / Term 1');
  const [url, init] = vi.mocked(fetch).mock.calls[0];
  expect(url).toBe('http://api.test/api/v1/students/export?division=JHS&format=csv');
  expect((init!.headers as Record<string, string>).Accept).toBe('text/csv');
  const [file, name] = vi.mocked(saveFile).mock.calls[0];
  expect([...new Uint8Array(await file.arrayBuffer())].slice(0, 3)).toEqual([0xef, 0xbb, 0xbf]);
  expect(name).toMatch(/^students-jhs-1a-term-1-\d{4}-\d\d-\d\d\.csv$/);
});

it('saves nothing when the backend refuses', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ success: false, error: { code: 'FORBIDDEN', message: 'No' } }), { status: 403 })));
  await expect(exportCsv('/students', {}, 'x')).rejects.toMatchObject({ kind: 'forbidden' });
  expect(saveFile).not.toHaveBeenCalled();
});
