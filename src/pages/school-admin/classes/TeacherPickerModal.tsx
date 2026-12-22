import { useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { useSave } from '../../../hooks/useSave';
import { useTeacherOptions } from '../../../hooks/useTeacherOptions';

interface Props { title: string; hint: string; currentId: string | null; /** The label for choosing nobody; leave out when a teacher is required. */ none?: string; onSave: (teacherId: string | null) => Promise<void>; onClose: () => void; }

/** Chooses a teacher for a class or for one of its subjects. Mount only while open. */
export function TeacherPickerModal({ title, hint, currentId, none, onSave, onClose }: Props) {
  const [id, setId] = useState(currentId ?? '');
  const { options, loading, error: loadError } = useTeacherOptions();
  const { saving, error, save, setError } = useSave();
  // A current teacher who is no longer active is not among the options, so the select would show another name.
  const known = options.some((o) => o.value === id);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!none && !known) return setError('Choose a teacher.');
    void save(() => onSave(known ? id : null));
  };
  return (
    <Modal open onClose={onClose} title={title}
      footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="teacher-picker" variant="primary" disabled={saving || loading || !!loadError}>{saving ? 'Saving…' : 'Save'}</Button></>}>
      <form id="teacher-picker" onSubmit={submit} className="space-y-3">
        <Select id="picked-teacher" label="Teacher" disabled={loading} value={known ? id : ''} onChange={(e) => setId(e.target.value)}
          options={[{ value: '', label: loading ? 'Loading teachers…' : none ?? 'Select a teacher' }, ...options]} />
        <p className="text-xs text-charcoal-muted">{hint}</p>
        {(error ?? loadError) && <p role="alert" className="text-xs text-danger">{error ?? loadError?.message}</p>}
      </form>
    </Modal>
  );
}
