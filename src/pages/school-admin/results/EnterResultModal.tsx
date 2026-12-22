import { useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { ApiError } from '../../../services/apiClient';
import { saveResult } from '../../../services/resultService';
import type { ResultContext, ResultRow } from '../../../types/result';

interface Props { row: ResultRow; ctx: ResultContext | null; subjectName: string; /** The term is closed, so a reason is needed (contract §9.18). */ correcting?: boolean; onClose: () => void; onSaved: () => void; }

// Mount only while open: each opening starts from the given row.
export function EnterResultModal({ row, ctx, subjectName, correcting, onClose, onSaved }: Props) {
  const [classScore, setClassScore] = useState(row.class_score === null ? '' : String(row.class_score));
  const [exam, setExam] = useState(row.exam_score === null ? '' : String(row.exam_score));
  const [remark, setRemark] = useState(row.remark ?? '');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ctx) return;
    const c = Number(classScore);
    const x = Number(exam);
    if (classScore === '' || !(c >= 0 && c <= row.class_score_max)) return setError(`The class score must be between 0 and ${row.class_score_max}.`);
    if (exam === '' || !(x >= 0 && x <= row.exam_score_max)) return setError(`The exam score must be between 0 and ${row.exam_score_max}.`);
    const next = { class_score: c, exam_score: x, remark: remark.trim() || null };
    if (correcting && c === row.class_score && x === row.exam_score && next.remark === row.remark) return setError('Nothing has changed yet.');
    if (correcting && !reason.trim()) return setError('Give the reason for this correction.');
    setSaving(true); setError(null);
    try { await saveResult(ctx, row.student_id, row.result_id, correcting ? { ...next, reason: reason.trim() } : next); onSaved(); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Unable to save this result. Please try again.'); }
    finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={`${correcting ? 'Correct' : row.result_id ? 'Edit' : 'Enter'} result · ${row.display_name}`}
      footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="result-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Result'}</Button></>}>
        <form id="result-form" noValidate onSubmit={submit} className="space-y-4">
          <p className="text-xs text-charcoal-muted">{row.admission_number} · {subjectName}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label={`Class score (out of ${row.class_score_max})`} type="number" min={0} max={row.class_score_max} step="any" required value={classScore} onChange={(e) => setClassScore(e.target.value)} />
            <Input label={`Exam score (out of ${row.exam_score_max})`} type="number" min={0} max={row.exam_score_max} step="any" required value={exam} onChange={(e) => setExam(e.target.value)} />
          </div>
          <p className="rounded-lg bg-warm-100 p-3 text-xs text-charcoal-lighter">The total and grade are calculated by the system when you save.</p>
          <div>
            <label htmlFor="result-remark" className="mb-1 block text-xs font-semibold text-charcoal-lighter">Teacher’s remark</label>
            <textarea id="result-remark" rows={3} maxLength={200} placeholder="Optional" value={remark} onChange={(e) => setRemark(e.target.value)}
              className="w-full rounded-lg border border-warm-200 bg-surface p-3 text-sm placeholder:text-charcoal-muted focus:outline-2 focus:outline-teal" />
          </div>
          {correcting && (
            <div>
              <label htmlFor="result-reason" className="mb-1 block text-xs font-semibold text-charcoal-lighter">Reason for the correction *</label>
              <textarea id="result-reason" rows={2} maxLength={300} required value={reason} onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-warm-200 bg-surface p-3 text-sm focus:outline-2 focus:outline-teal" />
              <p className="mt-1 text-xs text-charcoal-muted">The old marks, your name and this reason are kept. If the results are published, the student sees the change at once.</p>
            </div>
          )}
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        </form>
    </Modal>
  );
}
