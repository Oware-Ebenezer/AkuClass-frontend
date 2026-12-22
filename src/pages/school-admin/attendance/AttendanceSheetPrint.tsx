import { PrintDocument, PrintFacts, PrintSection, PrintTable } from '../../../components/print/Print';
import { ATTENDANCE_LABEL } from '../../../constants/attendance';
import type { AttendanceSession } from '../../../types/attendance';
import { formatClock, formatDate, formatDateTime } from '../../../utils/format';

/** The full register for one class and day, whatever search or status filter is on screen. */
export function AttendanceSheetPrint({ session: s }: { session: AttendanceSession }) {
  const { enrolled, present, absent, late, excused } = s.summary;
  return (
    <PrintDocument title="Attendance Sheet" subtitle={`${s.class_name} · ${formatDate(s.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}>
      <PrintSection>
        <PrintFacts items={[
          ['Class', s.class_name],
          ['Session', s.label],
          ['Recorded by', s.recorded_by?.display_name ?? 'Not recorded'],
          ['Submitted', formatDateTime(s.submitted_at)],
          ['Enrolled', enrolled],
          ['Present / Absent', `${present} / ${absent}`],
          ['Late / Excused', `${late} / ${excused}`],
        ]} />
      </PrintSection>
      <PrintSection>
        <PrintTable
          headers={['No.', 'Admission No.', 'Name', 'Status', 'Arrival', 'Note']}
          rows={[...s.records]
            .sort((a, b) => a.display_name.localeCompare(b.display_name))
            .map((r, n) => [n + 1, r.admission_number, r.display_name, ATTENDANCE_LABEL[r.status], r.arrival_time ? formatClock(r.arrival_time) : '', r.note ?? ''])}
          empty="No students on this register."
        />
      </PrintSection>
      <div className="mt-10 flex justify-between gap-8 break-inside-avoid">
        <div className="w-64 border-t border-black pt-1">Class teacher's signature</div>
        <div className="w-40 border-t border-black pt-1">Date</div>
      </div>
    </PrintDocument>
  );
}
