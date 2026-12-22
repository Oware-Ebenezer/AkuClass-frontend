import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_TYPES, type FileLink, type FilePurpose, type FileRecord } from '../../types/file';
import { ApiError } from '../apiClient';

// Dev-only stand-in for POST /files. It checks what the backend checks, then forgets the file.
let seq = 0;
export async function storeFile(file: File, purpose: FilePurpose): Promise<FileRecord> {
  await new Promise((r) => setTimeout(r, 400));
  if (purpose === 'PROFILE_PHOTO' && (!PROFILE_PHOTO_TYPES.includes(file.type) || file.size > PROFILE_PHOTO_MAX_BYTES)) {
    throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'The photo must be a JPEG, PNG or WebP file of up to 2 MB.',
      [{ field: 'file', code: 'INVALID', message: 'Use a JPEG, PNG or WebP file of up to 2 MB.' }]);
  }
  seq += 1;
  return { id: `file-${seq}`, file_name: file.name, file_type: file.type, file_size: file.size };
}

// Every sample attachment is the same one-page PDF.
function samplePdf(): string {
  const text = 'BT /F1 18 Tf 72 760 Td (AkuClass sample attachment) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const at = objects.map((o, i) => { const start = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return start; });
  const xref = pdf.length;
  return `${pdf}xref\n0 6\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
}

export async function fileLink(): Promise<FileLink> {
  await new Promise((r) => setTimeout(r, 300));
  const url = URL.createObjectURL(new Blob([samplePdf()], { type: 'application/pdf' }));
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return { url, expires_at: new Date(Date.now() + 60_000).toISOString() };
}
