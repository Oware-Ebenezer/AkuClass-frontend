import { useState } from 'react';
import { ApiError } from '../services/apiClient';
import { exportCsv } from '../services/exportService';
import { Button } from './ui/Button';
import { Icon } from './ui/Icon';

interface Props {
  label: string;
  /** The endpoint before `/export`, e.g. "/students" (contract §10.16). */
  path: string;
  /** The filters of the list on screen. The page is ignored: an export holds every page. */
  filters?: object;
  fileName: string;
  disabled?: boolean;
}

export function ExportButton({ label, path, filters = {}, fileName, disabled }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setBusy(true); setError(null);
    try { await exportCsv(path, filters, fileName); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to export. Please try again.'); }
    finally { setBusy(false); }
  };
  return (
    <>
      <Button variant="surface" disabled={disabled || busy} onClick={run}>
        <Icon name="download" size={18} className="text-charcoal-muted" />{busy ? 'Exporting…' : label}
      </Button>
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </>
  );
}
