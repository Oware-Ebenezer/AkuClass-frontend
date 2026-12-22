import { PrintDocument } from '../../../components/print/Print';
import type { ClassTimetable } from '../../../types/timetable';
import { TimetableGridPrint } from './TimetableGridPrint';

/** The weekly timetable for one class, on a landscape page. */
export function TimetablePrint({ timetable: t }: { timetable: ClassTimetable }) {
  return (
    <PrintDocument landscape title={`Class Timetable · ${t.class.name}`} subtitle={`${t.class.student_count} students · ${t.entries.length} lessons a week`}>
      <TimetableGridPrint
        periods={t.periods}
        cell={(day, period) => {
          const e = t.entries.find((x) => x.day_of_week === day && x.period_id === period.id);
          if (!e) return null;
          return (
            <>
              <div className="font-semibold">{e.subject.name}</div>
              <div>{e.teacher?.display_name ?? 'No teacher'}</div>
              {e.room && <div>{e.room}</div>}
            </>
          );
        }}
      />
    </PrintDocument>
  );
}
