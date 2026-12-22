import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { CardTitle } from '../../../components/ui/DetailField';
import { ErrorState } from '../../../components/ui/ErrorState';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { Select, type SelectOption } from '../../../components/ui/Select';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { useAsync } from '../../../hooks/useAsync';
import { useSave } from '../../../hooks/useSave';
import { useTeacherOptions } from '../../../hooks/useTeacherOptions';
import { getPreparationTeaching, saveTeaching } from '../../../services/preparationService';
import { listSubjects } from '../../../services/subjectService';
import type { PreparationClass, PreparationTeaching, StaffRef } from '../../../types/calendar';

interface Props { yearId: string; cls: PreparationClass['class']; /** Confirmed in an open year: changed on the class page from now on. */ locked: boolean; isOpen: boolean; onSaved: () => void; }
interface Row { subject_id: string; teacher_id: string; }
const activeSubjects = async () => (await listSubjects()).filter((s) => s.status === 'ACTIVE');

function Form({ teaching: { previous, saved }, subjects, teachers, yearId, cls, isOpen, onSaved }: { teaching: PreparationTeaching; subjects: SelectOption[]; teachers: SelectOption[] } & Omit<Props, 'locked'>) {
  // Only teachers who can still teach are carried over.
  const [kept] = useState(() => new Set(teachers.map((t) => t.value)));
  const idOf = (t: StaffRef | null) => (t && kept.has(t.id) ? t.id : '');
  const [classTeacher, setClassTeacher] = useState(() => (saved ? saved.class_teacher_id ?? '' : idOf(previous.class_teacher)));
  const [rows, setRows] = useState<Row[]>(() => (saved ? saved.subjects.map((s) => ({ subject_id: s.subject_id, teacher_id: s.teacher_id ?? '' }))
    : previous.subjects.filter((s) => subjects.some((x) => x.value === s.subject.id)).map((s) => ({ subject_id: s.subject.id, teacher_id: idOf(s.teacher) }))));
  const { saving, error, save } = useSave();
  const names = new Map(subjects.map((s) => [s.value, s.label]));
  const free = subjects.filter((s) => !rows.some((r) => r.subject_id === s.value));
  const options = [{ value: '', label: 'Needs a teacher' }, ...teachers];

  /** How the choice compares with last year, so only the changes need attention. */
  const compare = (was: StaffRef | null | undefined, now: string) => {
    if (was === undefined) return <Badge tone="teal">New this year</Badge>;
    if (!now) return <Badge tone="danger">{was && !was.active ? `${was.display_name} is no longer active` : 'Needs a teacher'}</Badge>;
    if (was?.id === now) return <Badge>Same as last year</Badge>;
    return <Badge tone="orange">{was ? `Was ${was.display_name}` : 'Had no teacher'}</Badge>;
  };
  const hadLast = previous.class_teacher !== null || previous.subjects.length > 0;
  const confirm = () => save(async () => {
    await saveTeaching(yearId, cls.id, { class_teacher_id: classTeacher || null, subjects: rows.map((r) => ({ subject_id: r.subject_id, teacher_id: r.teacher_id || null })) });
    onSaved();
  });
  return (
    <>
      <Card className="space-y-3">
        <CardTitle icon="person_apron">Class Teacher</CardTitle>
        <div className="flex flex-wrap items-center gap-3"><Select filled aria-label="Class teacher" className="w-full sm:w-80" disabled={saving} options={options} value={classTeacher} onChange={(e) => setClassTeacher(e.target.value)} />{hadLast && compare(previous.class_teacher, classTeacher)}</div>
      </Card>
      <Card className="space-y-4">
        <CardTitle icon="menu_book">Subjects and Their Teachers</CardTitle>
        {rows.length === 0 && <p className="text-sm text-charcoal-muted">No subjects yet. Add the ones this class takes.</p>}
        <ul className="space-y-3">
          {rows.map((r) => {
            const name = names.get(r.subject_id) ?? r.subject_id;
            const was = previous.subjects.find((s) => s.subject.id === r.subject_id);
            return (
              <li key={r.subject_id} className="flex flex-wrap items-center gap-3 rounded-lg bg-warm-100 p-3">
                <b className="w-full text-sm font-semibold sm:w-44">{name}</b>
                <Select aria-label={`Teacher of ${name}`} className="w-full sm:w-64" disabled={saving} options={options} value={r.teacher_id} onChange={(e) => setRows((all) => all.map((x) => (x === r ? { ...x, teacher_id: e.target.value } : x)))} />
                {hadLast && compare(was ? was.teacher : undefined, r.teacher_id)}
                <button type="button" disabled={saving} onClick={() => setRows((all) => all.filter((x) => x !== r))} className="ml-auto text-xs font-semibold text-charcoal-lighter hover:text-danger">Remove<span className="sr-only"> {name}</span></button>
              </li>
            );
          })}
        </ul>
        {free.length > 0 && <Select filled aria-label="Add a subject" className="w-full sm:w-72" disabled={saving} options={[{ value: '', label: 'Add a subject…' }, ...free]} value="" onChange={(e) => { const subject_id = e.target.value; if (subject_id) setRows((all) => [...all, { subject_id, teacher_id: '' }]); }} />}
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        <p className="text-xs text-charcoal-muted">{isOpen ? 'Takes effect as soon as you confirm.' : 'Teachers see this once the year is open.'}</p>
        <Button variant="primary" disabled={saving} onClick={() => void confirm()}>{saving ? 'Saving…' : 'Confirm Teachers'}</Button>
      </div>
    </>
  );
}

export function TeachingForm({ locked, ...props }: Props) {
  const { yearId, cls } = props;
  const teaching = useAsync(useCallback(() => getPreparationTeaching(yearId, cls.id), [yearId, cls.id]));
  const subjects = useAsync(activeSubjects);
  const teachers = useTeacherOptions();
  if (locked) return <ReadOnlyNote>The teachers of this class are confirmed and the year is open. Change them on the <Link to={`/app/classes/${encodeURIComponent(cls.id)}`} className="font-semibold text-teal hover:text-teal-dark">class page</Link>.</ReadOnlyNote>;
  const failed = [teaching, subjects, teachers].find((x) => x.error);
  if (failed?.error) return <Card><ErrorState title="Unable to load the teachers" message={`${failed.error.message} Please try again.`} onRetry={failed.reload} /></Card>;
  if (!teaching.data || !subjects.data || !teachers.data) return <Card><TextSkeleton label="Loading teachers…" lines={6} /></Card>;
  return <Form teaching={teaching.data} teachers={teachers.options} subjects={subjects.data.filter((s) => s.level === 'BOTH' || s.level === cls.division).map((s) => ({ value: s.id, label: s.name }))} {...props} />;
}
