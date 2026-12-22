import { Link } from 'react-router-dom';
import { Card } from '../../../../components/ui/Card';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { TextSkeleton } from '../../../../components/ui/Skeleton';
import type { TermRecord } from '../../../../types/student';
import type { RecordState } from './ResultsCard';
import { CardTitle } from './StudentInformationCard';

export function AttendanceSummaryCard({ record, term, movedOn }: { record: RecordState; term: TermRecord | null; movedOn: boolean }) {
  const a = term?.attendance;
  const blocks = a ? [
    { label: 'Present', value: a.present, box: 'bg-teal-pale', text: 'text-teal-dark' },
    { label: 'Absent', value: a.absent, box: 'bg-danger-pale', text: 'text-danger' },
    { label: 'Late', value: a.late, box: 'bg-orange-pale', text: 'text-orange-dark' },
    { label: 'Excused', value: a.excused, box: 'bg-warm-100', text: 'text-charcoal-lighter' },
  ] : [];
  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <CardTitle icon="event_available">Attendance Summary</CardTitle>
        {!movedOn && <Link to="/app/attendance" className="text-xs font-semibold text-teal hover:text-teal-dark">History →</Link>}
      </div>
      {record.loading && <TextSkeleton label="Loading attendance…" lines={4} />}
      {!record.loading && !record.error && !a && <EmptyState icon="event_available" title="No attendance yet" message="No register has been taken for this term." />}
      {record.error && <p className="text-xs text-charcoal-muted">Attendance could not be loaded.</p>}
      {!record.loading && a && term && <>
        <p className="text-xs text-charcoal-muted">{term.term.name}, {record.data?.academic_year.name}</p>
        <div className="space-y-2 rounded-xl bg-warm-100 p-4">
          <span className="text-4xl leading-[2.75rem] font-bold tracking-tight text-teal">{a.rate}%</span>
          <span className="block text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">Attendance rate over {a.sessions} sessions</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-warm-200" role="img" aria-label={`Attendance rate ${a.rate}%`}>
            <div className="h-full rounded-full bg-teal" style={{ width: `${a.rate}%` }} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {blocks.map((b) => (
            <div key={b.label} className={`flex flex-col rounded-lg p-3 ${b.box}`}>
              <span className={`text-[11px] font-bold tracking-wider uppercase ${b.text}`}>{b.label}</span>
              <span className={`mt-0.5 text-xl font-bold ${b.text}`}>{b.value}</span>
              <span className="text-xs text-charcoal-lighter">sessions</span>
            </div>
          ))}
        </div>
      </>}
    </Card>
  );
}
