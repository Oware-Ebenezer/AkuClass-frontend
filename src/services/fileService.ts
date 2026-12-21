import type { FilePurpose, FileRecord } from '../types/file';
import { USE_FIXTURES, apiPostForm } from './apiClient';

// POST /files, multipart (docs/api-contract.md §10.13, §12).
export async function uploadFile(file: File, purpose: FilePurpose): Promise<FileRecord> {
  if (USE_FIXTURES) return (await import('./fixtures/files')).storeFile(file, purpose);
  const body = new FormData();
  body.append('file', file);
  body.append('purpose', purpose);
  return apiPostForm<FileRecord>('/files', body);
}
