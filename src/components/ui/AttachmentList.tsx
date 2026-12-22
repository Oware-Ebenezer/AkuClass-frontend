import { useState } from 'react';
import { ApiError } from '../../services/apiClient';
import { downloadFile } from '../../services/fileService';
import type { Attachment } from '../../types/file';
import { formatBytes } from '../../utils/format';
import { Icon } from './Icon';

export function AttachmentList({ files }: { files: Attachment[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null);

  const download = async (f: Attachment) => {
    setBusyId(f.id); setFailed(null);
    try { await downloadFile(f.file_id, f.file_name); }
    catch (e) { setFailed({ id: f.id, message: e instanceof ApiError ? e.message : 'Unable to download this file. Please try again.' }); }
    finally { setBusyId(null); }
  };

  return (
    <ul className="space-y-2">
      {files.map((f) => (
        <li key={f.id} className="rounded-lg bg-warm-100 p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col"><span className="truncate text-xs font-semibold">{f.file_name}</span><span className="text-[11px] text-charcoal-muted">{formatBytes(f.file_size)}</span></div>
            <button type="button" disabled={busyId !== null} onClick={() => download(f)} aria-label={`Download ${f.file_name}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-teal hover:bg-warm-200 disabled:opacity-50">
              <Icon name="download" size={16} />{busyId === f.id ? 'Preparing…' : 'Download'}
            </button>
          </div>
          {failed?.id === f.id && <p role="alert" className="mt-1 text-xs text-danger">{failed.message}</p>}
        </li>
      ))}
    </ul>
  );
}
