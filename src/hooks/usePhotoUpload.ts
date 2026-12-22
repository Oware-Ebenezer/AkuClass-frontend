import { useRef } from 'react';
import { uploadFile } from '../services/fileService';

/** Uploads a chosen photo once: saving the form again after a problem reuses the uploaded file. */
export function usePhotoUpload() {
  const done = useRef<{ file: File; id: string } | null>(null);
  return async (file: File): Promise<string> => {
    if (done.current?.file !== file) done.current = { file, id: (await uploadFile(file, 'PROFILE_PHOTO')).id };
    return done.current.id;
  };
}
