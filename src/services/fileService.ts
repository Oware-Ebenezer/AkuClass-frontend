import type { FileLink, FilePurpose, FileRecord } from '../types/file';
import { ApiError, USE_FIXTURES, apiGet, apiPostForm } from './apiClient';

// POST /files, multipart (docs/api-contract.md §10.13, §12).
export async function uploadFile(file: File, purpose: FilePurpose): Promise<FileRecord> {
  if (USE_FIXTURES) return (await import('./fixtures/files')).storeFile(file, purpose);
  const body = new FormData();
  body.append('file', file);
  body.append('purpose', purpose);
  return apiPostForm<FileRecord>('/files', body);
}

const getFileLink = async (fileId: string): Promise<FileLink> => {
  if (USE_FIXTURES) return (await import('./fixtures/files')).fileLink();
  return apiGet<FileLink>(`/files/${encodeURIComponent(fileId)}/download`);
};

/**
 * Downloads a file through a link that expires within minutes (docs/api-contract.md §10.13). The link opens the file
 * without signing in, so it is used at once and never kept.
 */
export async function downloadFile(fileId: string, fileName: string): Promise<void> {
  const { url } = await getFileLink(fileId);
  const allowed = import.meta.env.DEV ? ['https:', 'http:', 'blob:'] : ['https:'];
  if (!URL.canParse(url) || !allowed.includes(new URL(url).protocol)) throw new ApiError('unknown', 0, 'UNSAFE_LINK', 'This file cannot be downloaded.');
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.target = '_blank'; // a failed link must not replace the app
  a.rel = 'noopener noreferrer';
  a.click();
}
