import { useState, type FormEvent } from 'react';
import { Button } from '../../../../components/ui/Button';
import { Modal } from '../../../../components/ui/Modal';
import { Select } from '../../../../components/ui/Select';
import { useAsync } from '../../../../hooks/useAsync';
import { useSave } from '../../../../hooks/useSave';
import { useTeacherOptions } from '../../../../hooks/useTeacherOptions';
import { assignSubject, setSubjectTeacher } from '../../../../services/classService';
import { listSubjects } from '../../../../services/subjectService';
import type { ClassDetail, ClassSubject } from '../../../../types/class';

interface Props { cls: ClassDetail; yearId: string; taken: ClassSubject[]; onClose: () => void; onSaved: () => void; }

/** Adds a subject to a class, with its teacher if one is chosen. Mount only while open. */
export function AssignSubjectModal({ cls, yearId, taken, onClose, onSaved }: Props) {
  const subjects = useAsync(listSubjects);
  const teachers = useTeacherOptions();
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  // The subject and its teacher are saved by two requests. If the second fails, trying again must not repeat the first.
  const [added, setAdded] = useState<ClassSubject | null>(null);
  const { saving, error, save, setError } = useSave();
  const loadError = subjects.error ?? teachers.error;
  const free = (subjects.data ?? []).filter((s) => s.status === 'ACTIVE' && s.level === cls.division && !taken.some((t) => t.subject.id === s.id));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!subjectId) return setError('Choose a subject.');
    void save(async () => {
      const item = added ?? await assignSubject(cls.id, subjectId, yearId);
      setAdded(item);
      if (teacherId) await setSubjectTeacher(item.id, teacherId);
      onSaved();
    });
  };
  const close = added ? onSaved : onClose;

  return (
    <Modal open onClose={close} title={`Assign a subject to ${cls.name}`}
      footer={<><Button onClick={close} disabled={saving}>{added ? 'Close' : 'Cancel'}</Button><Button type="submit" form="assign-subject" variant="primary" disabled={saving || subjects.loading}>{saving ? 'Saving…' : 'Assign Subject'}</Button></>}>
      <form id="assign-subject" onSubmit={submit} className="space-y-4">
        <Select id="assign-subject-id" label="Subject" disabled={subjects.loading || !!added} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}
          options={[{ value: '', label: subjects.loading ? 'Loading subjects…' : free.length ? 'Select a subject' : `This class already takes every active ${cls.division} subject` }, ...free.map((s) => ({ value: s.id, label: s.code ? `${s.name} (${s.code})` : s.name }))]} />
        <Select id="assign-teacher-id" label="Teacher (optional)" disabled={teachers.loading} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}
          options={[{ value: '', label: teachers.loading ? 'Loading teachers…' : 'Choose later' }, ...teachers.options]} />
        {added && error && <p className="text-xs text-charcoal-lighter">The subject was added, but its teacher was not saved.</p>}
        {(error ?? loadError) && <p role="alert" className="text-xs text-danger">{error ?? loadError?.message}</p>}
      </form>
    </Modal>
  );
}
