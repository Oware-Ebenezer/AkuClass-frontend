import { Badge } from '../../../../components/ui/Badge';
import { Card } from '../../../../components/ui/Card';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { ErrorState } from '../../../../components/ui/ErrorState';
import { Select } from '../../../../components/ui/Select';
import { TextSkeleton } from '../../../../components/ui/Skeleton';
import { Table, type Column } from '../../../../components/ui/Table';
import type { useAsync } from '../../../../hooks/useAsync';
import type { AcademicRecord, EnrollmentRecord, RecordResult, TermRecord } from '../../../../types/student';
import { CardTitle } from './StudentInformationCard';

const score = (v: number | null, max: number) => (v === null ? '—' : <>{v}<span className="text-xs text-charcoal-muted"> / {max}</span></>);
const columns: Column<RecordResult>[] = [
  { key: 'subject', header: 'Subject', render: (r) => <><span className="font-medium">{r.subject.name}</span>{r.remark && <span className="block text-xs text-charcoal-muted">{r.remark}</span>}</> },
  { key: 'class', header: 'Class', className: 'text-center whitespace-nowrap', render: (r) => score(r.class_score, r.class_score_max) },
  { key: 'exam', header: 'Exam', className: 'text-center whitespace-nowrap', render: (r) => score(r.exam_score, r.exam_score_max) },
  { key: 'total', header: 'Total', className: 'text-center', render: (r) => <b>{r.total ?? '—'}</b> },
  { key: 'grade', header: 'Grade', className: 'text-center', render: (r) => (r.grade ? <Badge tone={r.grade.startsWith('A') ? 'teal' : 'neutral'}>{r.grade}</Badge> : '—') },
];

export type RecordState = ReturnType<typeof useAsync<AcademicRecord | null>>;
interface Props {
  years: EnrollmentRecord[]; yearId: string; onYear: (id: string) => void;
  record: RecordState; term: TermRecord | null; onTerm: (id: string) => void;
}

/** Results of any year this admin may read. The year and term chosen here also drive the attendance card. */
export function ResultsCard({ years, yearId, onYear, record, term, onTerm }: Props) {
  const { data, error, loading, reload } = record;
  return (
    <Card className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <CardTitle icon="grade">Academic Record</CardTitle>
          <p className="text-xs text-charcoal-muted">{term && data ? `${data.class.name} · ${term.term.name}, ${data.academic_year.name}` : 'Results by year and term'}</p>
        </div>
        <div className="flex gap-2">
          <Select filled aria-label="Academic year" className="w-32" options={years.map((y) => ({ value: y.academic_year_id, label: y.academic_year }))} value={yearId} onChange={(e) => onYear(e.target.value)} />
          <Select filled aria-label="Term" className="w-36" disabled={!term} options={term && data ? data.terms.map((t) => ({ value: t.term.id, label: t.term.name })) : []} value={term?.term.id ?? ''} onChange={(e) => onTerm(e.target.value)} />
        </div>
      </div>
      {loading && <TextSkeleton label="Loading academic record…" lines={6} />}
      {error && <ErrorState title="Unable to load this record" message={`${error.message} Please try again.`} onRetry={reload} />}
      {!loading && !error && (term?.results.length
        ? <Table columns={columns} rows={term.results} getRowKey={(r) => r.result_id} />
        : <EmptyState icon="grade" title="No results yet" message="Results will appear here once they are entered." />)}
    </Card>
  );
}
