import { useCallback } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { useAsync } from '../../../hooks/useAsync';
import { getCorrections } from '../../../services/resultService';
import type { ResultRow } from '../../../types/result';
import { formatDateTime } from '../../../utils/format';

const Change = ({ label, from, to }: { label: string; from: string | number | null; to: string | number | null }) => (from === to ? null : <li>{label}: {from ?? 'none'} → <b>{to ?? 'none'}</b></li>);

/** What was changed after the term closed (contract §9.31). Mount only while open. */
export function CorrectionsModal({ row, onClose }: { row: ResultRow; onClose: () => void }) {
  const { data, error, loading } = useAsync(useCallback(() => getCorrections(row.result_id ?? ''), [row.result_id]));
  return (
    <Modal open onClose={onClose} title={`Corrections · ${row.display_name}`} footer={<Button onClick={onClose}>Close</Button>}>
      {loading && <TextSkeleton label="Loading corrections…" lines={3} />}
      {error && <p role="alert" className="text-xs text-danger">{error.message}</p>}
      {data && !error && (
        <ol className="space-y-3">
          {data.map((c) => (
            <li key={c.id} className="rounded-lg bg-warm-100 p-3 text-sm">
              <p>“{c.reason}”</p>
              <ul className="mt-2 text-xs"><Change label="Class score" from={c.old_class_score} to={c.new_class_score} /><Change label="Exam score" from={c.old_exam_score} to={c.new_exam_score} /><Change label="Remark" from={c.old_remark} to={c.new_remark} /></ul>
              <p className="mt-2 text-xs text-charcoal-muted">{c.corrected_by?.display_name ?? 'Unknown'} · {formatDateTime(c.corrected_at)}</p>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}
