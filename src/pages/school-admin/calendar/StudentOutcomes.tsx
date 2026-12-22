import { useCallback, useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { Select } from '../../../components/ui/Select';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { Table, type Column } from '../../../components/ui/Table';
import { OUTCOME_LABEL } from '../../../constants/calendar';
import { useAsync } from '../../../hooks/useAsync';
import { useSave } from '../../../hooks/useSave';
import { listClasses } from '../../../services/classService';
import { getPreparationStudents, saveOutcomes } from '../../../services/preparationService';
import type { Outcome, PreparationStudent } from '../../../types/calendar';
import type { ClassListItem } from '../../../types/class';
import { fetchAllPages } from '../../../utils/query';

interface Choice { outcome: Outcome; next_class_id: string; }
interface Props { yearId: string; classId: string; isOpen: boolean; onSaved: () => void; }
const activeClasses = () => fetchAllPages((page, page_size) => listClasses({ page, page_size, status: 'ACTIVE' }));
const allClasses = () => fetchAllPages((page, page_size) => listClasses({ page, page_size }));

function OutcomeForm({ rows, from, classes, yearId, isOpen, onSaved }: { rows: PreparationStudent[]; from: ClassListItem; classes: ClassListItem[] } & Omit<Props, 'classId'>) {
  const [choices, setChoices] = useState<Record<string, Choice>>(() => Object.fromEntries(rows.map((r) => {
    const c = r.saved ?? r.suggested;
    return [r.student.id, { outcome: c.outcome, next_class_id: c.next_class?.id ?? '' }];
  })));
  const { saving, error, save, setError } = useSave();
  const [tried, setTried] = useState(false);
  const level = Number(from.level.slice(-1));
  // A class one level up, or of the same level (contract §9.8).
  const nextFor = (o: Outcome) => (o === 'PROMOTED' || o === 'REPEATED' ? classes.filter((c) => c.level === `${from.division} ${level + (o === 'PROMOTED' ? 1 : 0)}`) : []);
  const outcomes: Outcome[] = level === 3 ? ['COMPLETED', 'REPEATED', 'LEFT'] : ['PROMOTED', 'REPEATED', 'LEFT'];
  const set = (id: string, patch: Partial<Choice>) => setChoices((all) => ({ ...all, [id]: { ...all[id], ...patch } }));
  const lacksClass = (c: Choice) => (c.outcome === 'PROMOTED' || c.outcome === 'REPEATED') && !c.next_class_id;
  const missing = rows.filter((r) => lacksClass(choices[r.student.id])).length;

  const confirm = () => {
    setTried(true);
    if (missing) return setError(`Choose the next class of ${missing} ${missing === 1 ? 'student' : 'students'}.`);
    void save(async () => {
      await saveOutcomes(yearId, rows.map((r) => ({ student_id: r.student.id, outcome: choices[r.student.id].outcome, next_class_id: choices[r.student.id].next_class_id || null })));
      onSaved();
    });
  };
  const columns: Column<PreparationStudent>[] = [
    { key: 'student', header: 'Student', className: 'whitespace-nowrap', render: ({ student: s }) => <><b className="font-semibold">{s.display_name}</b><span className="block text-xs text-charcoal-muted">{s.admission_number}</span></> },
    { key: 'average', header: 'Average', className: 'whitespace-nowrap text-center', render: (r) => r.average ?? <span className="text-charcoal-muted">—</span> },
    { key: 'attendance', header: 'Attendance', className: 'whitespace-nowrap text-center', render: (r) => (r.attendance_rate === null ? <span className="text-charcoal-muted">—</span> : `${r.attendance_rate}%`) },
    { key: 'outcome', header: 'Outcome', className: 'min-w-36', render: ({ student: s }) => (
      <Select filled aria-label={`Outcome of ${s.display_name}`} disabled={saving} options={outcomes.map((value) => ({ value, label: OUTCOME_LABEL[value] }))} value={choices[s.id].outcome}
        onChange={(e) => { const outcome = e.target.value as Outcome; const next = nextFor(outcome); set(s.id, { outcome, next_class_id: (next.find((c) => c.section === from.section) ?? (next.length === 1 ? next[0] : undefined))?.id ?? '' }); }} />
    ) },
    { key: 'next', header: 'Next Class', className: 'min-w-44', render: ({ student: s }) => {
      const next = nextFor(choices[s.id].outcome);
      if (choices[s.id].outcome === 'LEFT' || choices[s.id].outcome === 'COMPLETED') return <span className="text-xs text-charcoal-muted">No class. Records are kept.</span>;
      return <Select filled aria-label={`Next class of ${s.display_name}`} disabled={saving} error={tried && lacksClass(choices[s.id]) ? 'Choose a class.' : undefined}
        options={[{ value: '', label: next.length ? 'Select a class' : 'No active class at this level' }, ...next.map((c) => ({ value: c.id, label: c.name }))]} value={choices[s.id].next_class_id} onChange={(e) => set(s.id, { next_class_id: e.target.value })} />;
    } },
  ];
  const count = (o: Outcome) => rows.filter((r) => choices[r.student.id].outcome === o).length;
  return (
    <>
      <p className="flex items-start gap-2 rounded-lg bg-teal-pale p-3 text-xs"><Icon name="lightbulb" size={18} className="text-teal" /><span>These are suggestions until you confirm the class. The average is shown to help; it never decides.{level === 3 && from.division === 'JHS' ? ' A student who continues in your SHS is completed here, then placed in SHS 1 from their profile.' : ''}</span></p>
      <Card className="overflow-hidden p-0"><Table columns={columns} rows={rows} getRowKey={(r) => r.student.id} /></Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-charcoal-muted">{outcomes.map((o) => `${OUTCOME_LABEL[o]}: ${count(o)}`).join(' · ')}{isOpen ? '. Students are placed as soon as you confirm.' : ''}</p>
        <div className="flex items-center gap-3">{error && <p role="alert" className="text-xs text-danger">{error}</p>}<Button variant="primary" disabled={saving} onClick={confirm}>{saving ? 'Saving…' : 'Confirm Class'}</Button></div>
      </div>
    </>
  );
}

export function StudentOutcomes({ classId, ...props }: Props) {
  const students = useAsync(useCallback(() => getPreparationStudents(props.yearId, classId), [props.yearId, classId]));
  const classes = useAsync(activeClasses);
  const every = useAsync(allClasses); // last year's class may be inactive now
  const failed = [students, classes, every].find((x) => x.error);
  const from = every.data?.find((c) => c.id === classId);
  if (failed?.error) return <Card><ErrorState title="Unable to load the students" message={`${failed.error.message} Please try again.`} onRetry={failed.reload} /></Card>;
  if (!students.data || !classes.data || !from) return <Card className="overflow-hidden p-0"><TableSkeleton label="Loading students…" avatar={false} /></Card>;
  if (!students.data.length) return <Card><EmptyState icon="school" title="No students" message="This class had no students last year." /></Card>;
  return <OutcomeForm rows={students.data} from={from} classes={classes.data} {...props} />;
}
