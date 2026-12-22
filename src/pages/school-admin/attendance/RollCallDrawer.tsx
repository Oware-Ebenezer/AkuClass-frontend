import { useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '../../../components/ui/Button';
import { Drawer } from '../../../components/ui/Drawer';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Input } from '../../../components/ui/Input';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { ATTENDANCE_LABEL, ATTENDANCE_ORDER } from '../../../constants/attendance';
import { useAsync } from '../../../hooks/useAsync';
import { useSave } from '../../../hooks/useSave';
import { takeRollCall } from '../../../services/attendanceService';
import { listClassStudents } from '../../../services/classService';
import type { AttendanceStatus } from '../../../types';
import { formatDate } from '../../../utils/format';
import { fetchAllPages } from '../../../utils/query';

interface Props { classId: string; className: string; date: string; onClose: () => void; onSaved: () => void; }
interface Mark { status: AttendanceStatus; time: string; }

const CHOSEN: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-teal text-white', ABSENT: 'bg-danger-pale text-danger', LATE: 'bg-orange text-on-orange', EXCUSED: 'bg-warm-200 text-charcoal',
};

/** One class's register for one day. Nobody is marked in advance, so no one is recorded present by accident. */
export function RollCallDrawer({ classId, className, date, onClose, onSaved }: Props) {
  const roll = useAsync(useCallback(async () => (await fetchAllPages((page, page_size) => listClassStudents(classId, { page, page_size }))).filter((s) => s.status === 'ACTIVE'), [classId]));
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [search, setSearch] = useState('');
  const [onlyWaiting, setOnlyWaiting] = useState(false);
  const { saving, error, save, setError } = useSave();
  const list = useRef<HTMLUListElement>(null);

  const students = roll.error ? [] : roll.data ?? [];
  const waiting = students.filter((s) => !marks[s.id]);
  // A filter only hides rows: every mark is kept, and the whole class is still saved. Rows keep their number on the roll.
  const q = search.trim().toLowerCase();
  const shown = students.map((s, i) => ({ s, n: i + 1 })).filter(({ s }) =>
    (!onlyWaiting || !marks[s.id]) && (!q || s.display_name.toLowerCase().includes(q) || s.admission_number.toLowerCase().includes(q)));
  const showAll = () => { setSearch(''); setOnlyWaiting(false); };
  const mark = (id: string, change: Partial<Mark>) => { setError(null); setMarks((m) => ({ ...m, [id]: { ...{ status: 'PRESENT' as const, time: '' }, ...m[id], ...change } })); };
  const count = (st: AttendanceStatus) => students.filter((s) => marks[s.id]?.status === st).length;

  const submit = () => {
    if (waiting.length) {
      setError(`${waiting.length} ${waiting.length === 1 ? 'student is' : 'students are'} not marked yet.`);
      flushSync(showAll); // the student may be hidden by the filter
      list.current?.querySelector<HTMLInputElement>(`[data-student="${CSS.escape(waiting[0].id)}"] input`)?.focus();
      return;
    }
    void save(async () => {
      await takeRollCall({
        class_id: classId, date,
        records: students.map((s) => ({ student_id: s.id, status: marks[s.id].status, arrival_time: (marks[s.id].status === 'LATE' && marks[s.id].time) || null, note: null })),
      });
      onSaved();
    });
  };
  const mayClose = () => !saving && (Object.keys(marks).length === 0 || window.confirm('This roll call is not saved. Close and lose the marks?'));

  return (
    <Drawer title={`Roll call · ${className}`} busy={saving} mayClose={mayClose} onClose={onClose}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-warm-50 px-6 py-3 text-sm">
        <span>{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
        <Button variant="surface" disabled={saving || waiting.length === 0 || Boolean(q)} title={q ? 'Clear the search to mark the rest of the class' : undefined} onClick={() => waiting.forEach((s) => mark(s.id, { status: 'PRESENT' }))}>Mark the rest present</Button>
      </div>
      {students.length > 0 && !roll.loading && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-warm-200 px-6 py-3">
          {/* Coming back to the box selects the last name, so the next one can be typed over it. */}
          <Input filled icon="search" type="search" aria-label="Search the class roll" className="min-w-48 flex-1" placeholder="Name or admission no."
            value={search} onChange={(e) => setSearch(e.target.value)} onFocus={(e) => e.target.select()} />
          <button type="button" aria-pressed={onlyWaiting} onClick={() => setOnlyWaiting((v) => !v)}
            className={`h-10 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-teal ${onlyWaiting ? 'bg-teal text-white' : 'bg-warm-100 text-charcoal-lighter hover:bg-warm-200'}`}>
            Not marked ({waiting.length})
          </button>
        </div>
      )}
      <div className="relative min-h-0 flex-1 overflow-y-auto">{/* relative: keeps the hidden radio buttons inside the scrolling list */}
        {roll.loading && <TableSkeleton label="Loading the class roll…" />}
        {roll.error && <ErrorState title="Unable to load the class roll" message={`${roll.error.message} Please try again.`} onRetry={roll.reload} />}
        {!roll.loading && !roll.error && students.length === 0 && <EmptyState icon="groups" title="No students in this class" message="Add students to the class before taking its roll call." />}
        {!roll.loading && students.length > 0 && shown.length === 0 && (
          <EmptyState title={q ? 'No students found' : 'Everyone is marked'} message={q ? 'Check the spelling, or try the admission number.' : 'You can save the roll call.'}
            action={<Button onClick={showAll}>Show the whole class</Button>} />
        )}
        {!roll.loading && (
          <ul ref={list} className="divide-y divide-warm-200">
            {shown.map(({ s, n }) => {
              const m = marks[s.id];
              return (
                <li key={s.id} data-student={s.id} className="flex flex-col gap-2 px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="w-6 shrink-0 text-xs text-charcoal-muted">{n}.</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{s.display_name}</p>
                      <p className="text-xs text-charcoal-muted">{s.admission_number}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {m?.status === 'LATE' && (
                      <input type="time" aria-label={`Arrival time for ${s.display_name}`} value={m.time} disabled={saving} onChange={(e) => mark(s.id, { time: e.target.value })}
                        className="h-8 rounded-lg bg-warm-100 px-2 text-xs focus:outline-2 focus:outline-teal" />
                    )}
                    <fieldset disabled={saving} className="flex rounded-lg bg-warm-100 p-0.5">
                      <legend className="sr-only">Attendance for {s.display_name}</legend>
                      {ATTENDANCE_ORDER.map((st) => (
                        <label key={st} className={`cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal ${m?.status === st ? CHOSEN[st] : 'text-charcoal-lighter hover:text-charcoal'}`}>
                          <input type="radio" name={`mark-${s.id}`} className="sr-only" checked={m?.status === st} onChange={() => mark(s.id, { status: st })} />
                          {ATTENDANCE_LABEL[st]}
                        </label>
                      ))}
                    </fieldset>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <footer className="shrink-0 space-y-3 border-t border-warm-200 px-6 py-4">
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-xs text-charcoal-muted">{ATTENDANCE_ORDER.map((st) => `${ATTENDANCE_LABEL[st]} ${count(st)}`).join(' · ')}{waiting.length > 0 && ` · Not marked ${waiting.length}`}</p>
          <div className="flex gap-2">
            <Button disabled={saving} onClick={() => { if (mayClose()) onClose(); }}>Cancel</Button>
            <Button variant="primary" disabled={saving || roll.loading || students.length === 0} onClick={submit}>{saving ? 'Saving…' : 'Save Roll Call'}</Button>
          </div>
        </div>
      </footer>
    </Drawer>
  );
}
