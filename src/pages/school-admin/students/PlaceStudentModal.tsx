import { useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { useSave } from '../../../hooks/useSave';
import { getClassOptions } from '../../../services/classService';
import { enrollStudent } from '../../../services/preparationService';
import type { Student } from '../../../types/student';
import { todayIso } from '../../../utils/format';
import { Field, TextInput } from './add/fields';

const activeClasses = () => getClassOptions(undefined, 'ACTIVE');

/** Gives a class to a student who has none in the active year (contract §10.4). Mount only while open. */
export function PlaceStudentModal({ student: s, onClose, onSaved }: { student: Student; onClose: () => void; onSaved: () => void }) {
  const { year, managesSchool } = useSession();
  const classes = useAsync(activeClasses);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(todayIso);
  const { saving, error, fields, save, setFields } = useSave(['class_id', 'start_date']);
  // Only an admin of both divisions takes a student from JHS into SHS (contract §7.5).
  const options = (classes.data ?? []).filter((c) => c.division === s.division || managesSchool);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!classId) return setFields({ class_id: 'Choose a class.' });
    void save(async () => { await enrollStudent({ student_id: s.id, class_id: classId, start_date: date }); onSaved(); });
  };
  return (
    <Modal open onClose={onClose} title={`Place ${s.display_name} in a class`}
      footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="place-form" variant="primary" disabled={saving || classes.loading}>{saving ? 'Saving…' : 'Place Student'}</Button></>}>
      <form id="place-form" noValidate onSubmit={submit} className="space-y-4">
        <Select id="class_id" label={`Class in ${year?.name ?? 'the active year'}`} disabled={saving || classes.loading} error={fields.class_id} value={classId} onChange={(e) => setClassId(e.target.value)}
          options={[{ value: '', label: classes.loading ? 'Loading classes…' : 'Select a class' }, ...options.map((c) => ({ value: c.id, label: c.name }))]} />
        <Field id="start_date" label="First Day in This Class" required error={fields.start_date}><TextInput id="start_date" type="date" value={date} onValue={setDate} error={fields.start_date} disabled={saving} /></Field>
        <p className="text-xs text-charcoal-muted">The student keeps the same record and history.{s.status === 'ACTIVE' ? '' : ' Their account becomes active again.'}</p>
        {(error ?? classes.error) && <p role="alert" className="text-xs text-danger">{error ?? classes.error?.message}</p>}
      </form>
    </Modal>
  );
}
