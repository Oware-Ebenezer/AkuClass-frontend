import { useCallback, useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { CATEGORY_LABEL } from '../../../constants/assignment';
import { useAsync } from '../../../hooks/useAsync';
import { useSave } from '../../../hooks/useSave';
import { getAssignment, updateAssignment } from '../../../services/assignmentService';
import type { AssignmentCategory, AssignmentDetail } from '../../../types/assignment';
import { changedFields } from '../../../utils/changes';

const categoryOptions = (Object.keys(CATEGORY_LABEL) as AssignmentCategory[]).map((v) => ({ value: v, label: CATEGORY_LABEL[v] }));
/** An ISO time as a datetime-local field shows it, in the user's time zone. */
const toLocal = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

interface Props { assignmentId: string; onClose: () => void; onSaved: () => void; }

/** Changes a draft or published assignment. Loads it first, since a list row has no instructions. Mount only while open. */
export function EditAssignmentModal({ assignmentId, onClose, onSaved }: Props) {
  const { data, error, reload } = useAsync(useCallback(() => getAssignment(assignmentId), [assignmentId]));
  if (data) return <EditForm a={data} onClose={onClose} onSaved={onSaved} />;
  return (
    <Modal open onClose={onClose} title="Edit Assignment" footer={<Button onClick={onClose}>Cancel</Button>}>
      {error ? <ErrorState title="Unable to load this assignment" message={error.message} onRetry={reload} /> : <TextSkeleton label="Loading assignment…" lines={5} />}
    </Modal>
  );
}

function EditForm({ a, onClose, onSaved }: { a: AssignmentDetail; onClose: () => void; onSaved: () => void }) {
  const [first] = useState({ title: a.title, category: a.category, max_score: String(a.max_score), deadline: toLocal(a.deadline), instructions: a.instructions ?? '' });
  const [form, setForm] = useState(first);
  const { saving, error, fields, save, setError } = useSave(['title', 'max_score', 'deadline']);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const graded = a.summary.graded > 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!(Number(form.max_score) > 0)) return setError('Maximum score must be greater than 0.');
    const payload = (v: typeof form) => ({ title: v.title.trim(), category: v.category, max_score: Number(v.max_score), deadline: new Date(v.deadline).toISOString(), instructions: v.instructions.trim() || null });
    void save(async () => {
      const changes = changedFields(payload(first), payload(form));
      if (Object.keys(changes).length) await updateAssignment(a.id, changes);
      onSaved();
    });
  };

  return (
    <Modal open onClose={onClose} title="Edit Assignment"
      footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="edit-assignment-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</Button></>}>
      <form id="edit-assignment-form" onSubmit={submit} className="space-y-4">
        <p className="rounded-lg bg-warm-100 p-3 text-xs text-charcoal-lighter">{a.subject.name} for {a.class.name}{a.teacher && `, set by ${a.teacher.display_name}`}. {a.status === 'PUBLISHED' && 'Learners see your changes straight away.'}</p>
        <Input id="edit-title" label="Title" required value={form.title} error={fields.title} onChange={(e) => set({ title: e.target.value })} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select id="edit-category" label="Category" options={categoryOptions} value={form.category} onChange={(e) => set({ category: e.target.value as AssignmentCategory })} />
          <Input id="edit-max-score" label="Maximum score" type="number" min={1} step="any" required disabled={graded} hint={graded ? 'Fixed, because work has been graded.' : undefined} value={form.max_score} error={fields.max_score} onChange={(e) => set({ max_score: e.target.value })} />
        </div>
        <Input id="edit-deadline" label="Deadline" type="datetime-local" required value={form.deadline} error={fields.deadline} onChange={(e) => set({ deadline: e.target.value })} />
        <div>
          <label htmlFor="edit-instructions" className="mb-1 block text-xs font-semibold text-charcoal-lighter">Instructions</label>
          <textarea id="edit-instructions" rows={4} value={form.instructions} onChange={(e) => set({ instructions: e.target.value })}
            className="w-full rounded-lg border border-warm-200 bg-surface p-3 text-sm placeholder:text-charcoal-muted focus:outline-2 focus:outline-teal" />
        </div>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
