import { Icon } from '../../../components/ui/Icon';
import { DAYS } from '../../../constants/timetable';
import type { ClassTimetable, TimetableEntry } from '../../../types/timetable';

interface Props<E> {
  data: { periods: ClassTimetable['periods']; entries: E[] };
  /** Without these the week is read-only. */
  onEdit?: (entry: E) => void;
  onAdd?: (day: number, periodId: string) => void;
  /** The line under the subject: the teacher, unless given. */
  under?: (entry: E) => string;
}
const teacherOf = (e: TimetableEntry) => e.teacher?.display_name ?? 'No teacher';

export function TimetableMatrix<E extends TimetableEntry>({ data, onEdit, onAdd, under = teacherOf }: Props<E>) {
  const box = 'flex min-h-[84px] w-full flex-col justify-between gap-1 rounded-lg p-2.5 text-left shadow-sm';
  const lesson = (entry: E) => (
    <>
      <span className="flex items-start justify-between gap-1">
        <span className="text-sm font-bold">{entry.subject.name}</span>
        {entry.conflict && <Icon name="warning" size={16} className="shrink-0 text-danger" />}
      </span>
      <span className="flex flex-col text-[11px] text-charcoal-muted">
        <span className="truncate">{under(entry)}</span>
        {entry.room && <span>{entry.room}</span>}
        {entry.conflict && <span className="font-semibold text-danger">Teacher clash</span>}
      </span>
    </>
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] border-collapse text-left">
        <thead>
          <tr className="bg-warm-100">
            <th scope="col" className="sticky left-0 z-10 w-32 bg-warm-100 px-3 py-3 text-[11px] font-bold tracking-wider text-charcoal-lighter uppercase">Day</th>
            {data.periods.map((p) => (
              <th key={p.id} scope="col" className={`px-2 py-3 text-center ${p.kind === 'LESSON' ? 'min-w-[130px]' : 'w-24 bg-warm-200/60'}`}>
                <div className="text-[11px] font-bold tracking-wider text-charcoal uppercase">{p.label}</div>
                <div className="text-[11px] font-normal text-charcoal-muted">{p.start_time} – {p.end_time}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d) => (
            <tr key={d.value} className="border-b border-warm-200 align-top">
              <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-3 text-left">
                <div className="text-sm font-bold text-teal">{d.label}</div>
                <div className="text-[11px] font-normal text-charcoal-muted">{data.entries.filter((e) => e.day_of_week === d.value).length} lessons</div>
              </th>
              {data.periods.map((p) => {
                if (p.kind !== 'LESSON') return <td key={p.id} className="bg-warm-100/60 px-1 py-2 text-center text-[11px] text-charcoal-muted">{p.kind === 'BREAK' ? p.label : ''}</td>;
                const here = data.entries.filter((e) => e.day_of_week === d.value && e.period_id === p.id);
                if (!onEdit) return (
                  <td key={p.id} className="space-y-1 p-1.5">
                    {here.map((e) => <div key={e.id} className={`${box} ${e.conflict ? 'bg-danger-pale' : 'bg-warm-100'}`}>{lesson(e)}</div>)}
                  </td>
                );
                const entry = here.at(0);
                return (
                  <td key={p.id} className="p-1.5">
                    {entry ? (
                      <button type="button" onClick={() => onEdit(entry)} title={entry.conflict ?? undefined}
                        className={`${box} transition-colors ${entry.conflict ? 'bg-danger-pale hover:bg-danger-pale/70' : 'bg-surface hover:bg-warm-100'}`}>
                        {lesson(entry)}
                      </button>
                    ) : (
                      <button type="button" onClick={() => onAdd?.(d.value, p.id)} aria-label={`Add a lesson on ${d.label}, ${p.label}`}
                        className="flex min-h-[84px] w-full items-center justify-center rounded-lg border border-dashed border-warm-300 text-charcoal-muted transition-colors hover:border-teal hover:text-teal">
                        <Icon name="add" size={18} />
                      </button>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
