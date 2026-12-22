import { useCallback, useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { CATEGORY_LABEL } from '../../../constants/assignment';
import { useAsync } from '../../../hooks/useAsync';
import { createAssignment, publishAssignment, updateAssignment } from '../../../services/assignmentService';
import { ApiError } from '../../../services/apiClient';
import { getClassSubjects } from '../../../services/classService';
import type { AssignmentCategory } from '../../../types/assignment';
import type { ClassListItem, ClassSubject } from '../../../types/class';
import type { MyClass } from '../../../types/teaching';

const categoryOptions = (Object.keys(CATEGORY_LABEL) as AssignmentCategory[]).map((v) => ({ value: v, label: CATEGORY_LABEL[v] }));
/** `myClasses` limits a teacher to the subjects they teach. */
interface Props { classes: ClassListItem[]; myClasses?: MyClass[]; onClose: () => void; onSaved: () => void; }

// Mount only while open: each opening starts blank.
export function CreateAssignmentModal({ classes, myClasses, onClose, onSaved }: Props) {
  const [classId, setClassId] = useState('');
  const [assignedId, setAssignedId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssignmentCategory>('HOMEWORK');
  const [maxScore, setMaxScore] = useState('30');
  const [instructions, setInstructions] = useState('');
  const [deadline, setDeadline] = useState('');
  const [publishNow, setPublishNow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null); // saved, but publishing it failed
  const subjects = useAsync(useCallback(() => (classId && !myClasses ? getClassSubjects(classId) : Promise.resolve([] as ClassSubject[])), [classId, myClasses]));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const score = Number(maxScore);
    if (!assignedId) return setError('Choose a class and a subject.');
    if (!(score > 0)) return setError('Maximum score must be greater than 0.');
    setSaving(true); setError(null);
    try {
      const details = { title: title.trim(), category, max_score: score, instructions: instructions.trim() || null, deadline: new Date(deadline).toISOString() };
      let id = draftId;
      // Trying again changes the saved draft instead of adding another.
      if (id) await updateAssignment(id, details);
      else { id = (await createAssignment({ ...details, teacher_assignment_id: assignedId })).id; setDraftId(id); }
      if (publishNow) await publishAssignment(id);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save this assignment. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const close = () => (draftId ? onSaved() : onClose()); // the list must show the draft
  const offered = myClasses ? classes.filter((c) => myClasses.some((m) => m.class.id === c.id && m.subjects.length > 0)) : classes;
  const subjectOptions = [
    { value: '', label: classId ? 'Select a subject' : 'Choose a class first' },
    ...(myClasses?.find((m) => m.class.id === classId)?.subjects ?? []).map((s) => ({ value: s.teacher_assignment_id, label: s.subject.name })),
    // Work is set by a teacher, so a subject without one cannot have an assignment yet.
    ...(subjects.data ?? []).flatMap((cs) => (cs.teacher_assignment_id && cs.teacher ? [{ value: cs.teacher_assignment_id, label: `${cs.subject.name} — ${cs.teacher.display_name}` }] : [])),
  ];
  const radio = 'flex flex-1 cursor-pointer items-start gap-2 rounded-lg border border-warm-200 p-3 text-sm has-[:checked]:border-teal has-[:checked]:bg-teal-pale';

  return (
    <Modal open onClose={close} title="Create Assignment"
      footer={<><Button onClick={close} disabled={saving}>{draftId ? 'Close' : 'Cancel'}</Button><Button type="submit" form="create-assignment-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : publishNow ? 'Save & Publish' : 'Save Draft'}</Button></>}>
      <form id="create-assignment-form" onSubmit={submit} className="space-y-4">
        <Input label="Title" required placeholder="e.g. Quadratic Equations Practice" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Class" options={[{ value: '', label: 'Select a class' }, ...offered.map((c) => ({ value: c.id, label: `${c.name} (${c.student_count} students)` }))]} value={classId} onChange={(e) => { setClassId(e.target.value); setAssignedId(''); }} disabled={draftId !== null} />
          <Select label="Subject" options={subjectOptions} value={assignedId} onChange={(e) => setAssignedId(e.target.value)} disabled={!classId || draftId !== null} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Category" options={categoryOptions} value={category} onChange={(e) => setCategory(e.target.value as AssignmentCategory)} />
          <Input label="Maximum score" type="number" min={1} step="any" required value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
        </div>
        <Input label="Deadline" type="datetime-local" required value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        <div>
          <label htmlFor="assignment-instructions" className="mb-1 block text-xs font-semibold text-charcoal-lighter">Instructions</label>
          <textarea id="assignment-instructions" rows={4} placeholder="What should learners do, and how will it be marked?" value={instructions} onChange={(e) => setInstructions(e.target.value)}
            className="w-full rounded-lg border border-warm-200 bg-surface p-3 text-sm placeholder:text-charcoal-muted focus:outline-2 focus:outline-teal" />
        </div>
        <fieldset className="flex flex-col gap-2 sm:flex-row">
          <legend className="mb-1 text-xs font-semibold text-charcoal-lighter">Publishing</legend>
          <label className={radio}><input type="radio" name="publish-mode" checked={!publishNow} onChange={() => setPublishNow(false)} className="mt-0.5 accent-teal" /><span><b className="block">Save as draft</b><span className="text-xs text-charcoal-muted">Visible to staff only</span></span></label>
          <label className={radio}><input type="radio" name="publish-mode" checked={publishNow} onChange={() => setPublishNow(true)} className="mt-0.5 accent-teal" /><span><b className="block">Publish now</b><span className="text-xs text-charcoal-muted">Visible to the class</span></span></label>
        </fieldset>
        {draftId && error && <p className="text-xs text-charcoal-lighter">Your assignment is saved as a draft, but not published.</p>}
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
