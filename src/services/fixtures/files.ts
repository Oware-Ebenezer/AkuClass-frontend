import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_TYPES, type FilePurpose, type FileRecord } from '../../types/file';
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
