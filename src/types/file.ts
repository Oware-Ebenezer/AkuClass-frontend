// docs/api-contract.md §10.13, §12. Only the id is used so far; the rest of the record is not yet defined.
export type FilePurpose = 'PROFILE_PHOTO';
export interface FileRecord { id: string; file_name: string; file_type: string; file_size: number; }

// Contract §9.13, §9.15, §10.13. A download asks for a new short-lived link with `file_id`.
export interface Attachment { id: string; file_id: string; file_name: string; file_size: number; file_type: string; }
export interface FileLink { url: string; expires_at: string; }

export const PROFILE_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PROFILE_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
