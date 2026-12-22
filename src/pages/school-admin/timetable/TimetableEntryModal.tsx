import { useCallback, useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { useSession } from '../../../context/session';
import { DAYS } from '../../../constants/timetable';
import { useAsync } from '../../../hooks/useAsync';
import { ApiError } from '../../../services/apiClient';
import { getClassSubjects } from '../../../services/classService';
import { createTimetableEntry, deleteTimetableEntry, updateTimetableEntry } from '../../../services/timetableService';
import type { ClassSubject } from '../../../types/class';
import type { Period, TimetableEntry } from '../../../types/timetable';

export interface EditorState { entry?: TimetableEntry; day?: number; periodId?: string; }
interface Props { editor: EditorState; classId: string; periods: Period[]; onClose: () => void; onSaved: () => void; }

// A lesson is a subject with its teacher, so one choice sets both ids.
const pairKey = (subjectId: string, teacherId: string) => `${subjectId}|${teacherId}`;

// Mount only while open: each opening starts from the given slot or lesson.
export function TimetableEntryModal({ editor, classId, periods, onClose, onSaved }: Props) {
  const { year } = useSession();
  const lessons = periods.filter((p) => p.kind === 'LESSON');
  const [day, setDay] = useState(editor.entry?.day_of_week ?? editor.day ?? 1);
  const [periodId, setPeriodId] = useState(editor.entry?.period_id ?? editor.periodId ?? lessons[0]?.id ?? '');
  const [taught, setTaught] = useState(editor.entry?.teacher ? pairKey(editor.entry.subject.id, editor.entry.teacher.id) : '');
  const [room, setRoom] = useState(editor.entry?.room ?? '');
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subjects = useAsync(useCallback((): Promise<ClassSubject[]> => (classId ? getClassSubjects(classId) : Promise.resolve([])), [classId]));

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); onSaved(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.'); }
    finally { setBusy(false); }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!taught) return setError('Choose a subject.');
    if (!year) return setError('Your school has no active academic year.');
    const [subject_id, teacher_id] = taught.split('|');
    const payload = { class_id: classId, subject_id, teacher_id, academic_year_id: year.id, day_of_week: day, period_id: periodId, room: room.trim() || null };
    run(() => (editor.entry ? updateTimetableEntry(editor.entry.id, payload) : createTimetableEntry(payload)));
  };

  const isEdit = Boolean(editor.entry);
  return (
    <Modal open onClose={onClose} title={isEdit ? 'Edit Timetable Entry' : 'Add Timetable Entry'}
      footer={<>
        {isEdit && (confirmRemove
          ? <Button className="mr-auto" disabled={busy} onClick={() => run(() => deleteTimetableEntry(editor!.entry!.id))}>Confirm remove</Button>
          : <button type="button" className="mr-auto inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-danger hover:bg-danger-pale" onClick={() => setConfirmRemove(true)}><Icon name="delete" size={16} />Remove lesson</button>)}
        <Button onClick={onClose} disabled={busy}>Cancel</Button>
        <Button type="submit" form="timetable-form" variant="primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
      </>}>
      <form id="timetable-form" onSubmit={submit} className="space-y-4">
        {editor.entry?.conflict && (
          <p className="flex items-start gap-2 rounded-lg bg-danger-pale p-3 text-xs text-danger"><Icon name="warning" size={18} className="shrink-0" />{editor.entry.conflict}</p>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Select label="Day" options={DAYS.map((d) => ({ value: String(d.value), label: d.label }))} value={String(day)} onChange={(e) => setDay(Number(e.target.value))} />
          <Select label="Period" options={lessons.map((p) => ({ value: p.id, label: `${p.label} (${p.start_time})` }))} value={periodId} onChange={(e) => setPeriodId(e.target.value)} />
        </div>
        <Select label="Subject & Teacher" options={[{ value: '', label: 'Select a subject' }, ...(subjects.data ?? []).flatMap((s) => (s.teacher ? [{ value: pairKey(s.subject.id, s.teacher.id), label: `${s.subject.name} — ${s.teacher.display_name}` }] : []))]} value={taught} onChange={(e) => setTaught(e.target.value)} />
        <Input label="Room" placeholder="Optional" maxLength={40} value={room} onChange={(e) => setRoom(e.target.value)} />
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
