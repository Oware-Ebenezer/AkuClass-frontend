import { saveFile } from '../utils/saveFile';
import { todayIso } from '../utils/format';
import { toQuery } from '../utils/query';
import { USE_FIXTURES, apiGetCsv } from './apiClient';

/** Downloads the whole filtered list as CSV (docs/api-contract.md §10.16). The backend writes the file and records the export. */
export async function exportCsv(path: string, filters: object, name: string): Promise<void> {
  const params = { ...filters, page: undefined, page_size: undefined };
  const file = USE_FIXTURES ? await (await import('./fixtures/exports')).csvFor(path, params) : await apiGetCsv(`${path}/export${toQuery({ ...params, format: 'csv' })}`);
  saveFile(file, `${name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase()}-${todayIso()}.csv`);
}
