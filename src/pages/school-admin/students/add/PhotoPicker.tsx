import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../../../components/ui/Icon';
import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_TYPES } from '../../../../types/file';

interface Props { file: File | null; error?: string; disabled?: boolean; onChange: (file: File | null, error?: string) => void; }

// Picks a profile photo and checks it the way the backend does (docs/api-contract.md §12). The upload happens on save.
export function PhotoPicker({ file, error, disabled, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const take = (f: File | undefined) => {
    if (!f) return;
    if (!PROFILE_PHOTO_TYPES.includes(f.type)) return onChange(null, 'Use a JPEG, PNG or WebP image.');
    if (f.size > PROFILE_PHOTO_MAX_BYTES) return onChange(null, 'The photo is larger than 2 MB. Choose a smaller one.');
    onChange(f);
  };

  return (
    <div>
      <span id="photo-label" className="mb-1 block text-xs font-semibold text-charcoal">Profile Photo <span className="font-normal text-charcoal-muted">(Optional)</span></span>
      <div
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!disabled) take(e.dataTransfer.files[0]); }}
        className={`flex items-center gap-4 rounded-xl border border-dashed p-4 transition-colors ${dragging ? 'border-teal bg-teal-pale' : error ? 'border-danger' : 'border-warm-300 bg-warm-100/60'}`}>
        {preview
          ? <img src={preview} alt="Selected profile photo" className="size-14 shrink-0 rounded-full object-cover" />
          : <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-warm-200 text-charcoal-muted"><Icon name="person" size={28} /></span>}
        <div className="min-w-0 flex-1 text-sm">
          {file ? (
            <p className="truncate font-semibold">{file.name}</p>
          ) : (
            <p>Drag and drop a photo here, or{' '}
              <button type="button" id="photo" disabled={disabled} aria-describedby={error ? 'photo-error' : 'photo-hint'} onClick={() => input.current?.click()}
                className="font-semibold text-teal underline focus-visible:outline-2 focus-visible:outline-teal">browse</button>
            </p>
          )}
          <p id="photo-hint" className="mt-0.5 text-xs text-charcoal-muted">JPEG, PNG or WebP, up to 2 MB</p>
        </div>
        {file && (
          <div className="flex shrink-0 gap-1">
            <button type="button" id="photo" disabled={disabled} onClick={() => input.current?.click()} className="rounded-md px-2 py-1 text-xs font-semibold text-teal hover:bg-teal-pale">Change</button>
            <button type="button" disabled={disabled} onClick={() => onChange(null)} className="rounded-md px-2 py-1 text-xs font-semibold text-charcoal-muted hover:bg-warm-200">Remove</button>
          </div>
        )}
        <input ref={input} type="file" accept={PROFILE_PHOTO_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-labelledby="photo-label"
          onChange={(e) => { take(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {error && <p id="photo-error" className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
