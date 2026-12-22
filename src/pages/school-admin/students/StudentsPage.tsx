import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { PageContainer } from '../../../components/layout/PageContainer';
import { Badge } from '../../../components/ui/Badge';
import { ExportButton } from '../../../components/ExportButton';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { PrintButton } from '../../../components/print/Print';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { useSession } from '../../../context/session';
import { useAcademicYears } from '../../../hooks/useAcademicYears';
import { useAsync } from '../../../hooks/useAsync';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getClassOptions } from '../../../services/classService';
import { getStudentSummary, listStudents } from '../../../services/studentService';
import type { StudentListParams } from '../../../types/student';
import { fetchAllPages } from '../../../utils/query';
import { STATUS_LABEL } from '../../../constants/student';
import { StudentRosterPrint } from './StudentRosterPrint';
import { StudentFilters, type StudentFilterState } from './StudentFilters';
import { StudentSummaryBand } from './StudentSummaryBand';
import { StudentsTable } from './StudentsTable';
import { AddStudentDrawer } from './add/AddStudentDrawer';

const PAGE_SIZE = 10;

export default function StudentsPage() {
  const { divisions, combinedSchool, year } = useSession();
  const years = useAcademicYears();
  const initialFilters: StudentFilterState = { search: '', division: '', class_id: '', status: '', academic_year_id: year?.id ?? '' };
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  // Other screens link here with ?new=1 to open the Add Student form.
  const [query, setQuery] = useSearchParams();
  const [adding, setAdding] = useState(() => query.get('new') === '1');
  useEffect(() => { if (query.has('new')) setQuery({}, { replace: true }); }, [query, setQuery]);
  const twoDivisions = divisions.length > 1;
  // A JHS head of a combined school can look up students who have moved up to SHS (contract §7.5, §10.4).
  const hasPast = combinedSchool && !twoDivisions && divisions[0] === 'JHS';
  const [movedOn, setMovedOn] = useState(false);
  const search = useDebouncedValue(filters.search.trim(), 300);

  const params = useMemo<StudentListParams>(() => ({
    page, page_size: PAGE_SIZE, search: search || undefined, division: filters.division || undefined,
    class_id: filters.class_id || undefined, status: filters.status || undefined, academic_year_id: movedOn ? undefined : filters.academic_year_id || undefined,
    moved_on: movedOn || undefined,
  }), [page, search, movedOn, filters.division, filters.class_id, filters.status, filters.academic_year_id]);

  const students = useAsync(useCallback(() => listStudents(params), [params]));
  const summary = useAsync(getStudentSummary);
  const classes = useAsync(useCallback(() => getClassOptions(filters.academic_year_id || undefined), [filters.academic_year_id]));

  const classOptions = (classes.data ?? [])
    .filter((c) => !filters.division || c.division === filters.division)
    .map((c) => ({ value: c.id, label: c.name }));
  const hasFilters = Boolean(filters.search || filters.division || filters.class_id || filters.status);
  const clear = () => { setFilters(initialFilters); setPage(1); };
  const show = (past: boolean) => { setMovedOn(past); clear(); };
  // The search box in the header sends a name here, also while this page is open.
  const location = useLocation();
  const [seen, setSeen] = useState('');
  if (location.key !== seen) {
    setSeen(location.key);
    const find = (location.state as { find?: string } | null)?.find;
    if (find) { setMovedOn(false); setFilters({ ...initialFilters, search: find }); setPage(1); }
  }
  const change = (patch: Partial<StudentFilterState>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };

  const filterLabel = [
    twoDivisions ? filters.division || 'All divisions' : divisions[0],
    movedOn ? 'moved to SHS' : classOptions.find((c) => c.value === filters.class_id)?.label ?? 'all classes',
    filters.status ? STATUS_LABEL[filters.status] : 'all statuses',
    search ? `matching "${search}"` : '',
  ].filter(Boolean).join(', ');

  const { data, error, loading, reload } = students;
  const rows = data && !error ? data.data : null;

  return (
    <PageContainer
      eyebrow={<>Academics<Icon name="chevron_right" size={14} />Enrollment Registry</>}
      title="Students"
      description="Manage student records, enrollment status, and class assignments."
      actions={<>
        <ExportButton label="Export CSV" path="/students" filters={params} fileName="students" />
        <PrintButton label="Print Rosters"
          load={() => fetchAllPages((p, size) => listStudents({ ...params, page: p, page_size: size }))}
          render={(rows) => <StudentRosterPrint students={rows} filterLabel={filterLabel} />} />
        <Button variant="primary" onClick={() => setAdding(true)}><Icon name="person_add" />Add Student</Button>
      </>}
    >
      {hasPast && (
        <div className="inline-flex self-start rounded-lg bg-warm-100 p-1" role="group" aria-label="Students to show">
          {([[false, 'Current students'], [true, 'Moved to SHS']] as const).map(([past, label]) => (
            <button key={label} type="button" aria-pressed={movedOn === past} onClick={() => show(past)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${movedOn === past ? 'bg-surface text-teal shadow-sm' : 'text-charcoal-lighter hover:text-charcoal'}`}>{label}</button>
          ))}
        </div>
      )}
      {summary.data && !movedOn && <StudentSummaryBand summary={summary.data} />}
      <StudentFilters value={filters} yearOptions={years.options} classOptions={classOptions} onChange={change} onClear={clear} movedOn={movedOn} />
      {movedOn && <ReadOnlyNote>These students have moved to SHS. You can read their profile and JHS years, but not change them.</ReadOnlyNote>}

      <div className="flex flex-col justify-between gap-2 px-1 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{data && !error ? `${data.pagination.total.toLocaleString()} students` : 'Students'}</span>
          {summary.data && twoDivisions && <><Badge tone="teal" dot>JHS: {summary.data.jhs.toLocaleString()}</Badge><Badge tone="orange" dot>SHS: {summary.data.shs.toLocaleString()}</Badge></>}
        </div>
        <div className="flex items-center gap-4 text-xs text-charcoal-muted">
          <span className="flex items-center gap-1"><Icon name="sort" size={16} />Sort: <b className="text-charcoal">Last Name (A-Z)</b></span>
          <span>Show: <b className="text-charcoal">{PAGE_SIZE}</b></span>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        {loading && !data && <TableSkeleton label="Loading students…" />}
        {error && <ErrorState title="Unable to load students" message={`${error.message} Please try again.`} onRetry={reload} />}
        {rows && rows.length === 0 && (
          <EmptyState title="No students found" message="Try changing your search or filters."
            action={hasFilters ? <Button variant="primary" onClick={clear}>Clear Filters</Button> : undefined} />
        )}
        {rows && rows.length > 0 && data && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <StudentsTable rows={rows} onChanged={() => { reload(); summary.reload(); }} />
            <div className="border-t border-warm-200">
              <Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="students" />
            </div>
          </div>
        )}
      </Card>
      {adding && <AddStudentDrawer onClose={() => setAdding(false)} onRegistered={() => { reload(); summary.reload(); }} />}
    </PageContainer>
  );
}
