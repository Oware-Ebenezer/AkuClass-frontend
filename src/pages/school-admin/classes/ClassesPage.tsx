import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { useSession } from '../../../context/session';
import { useAcademicYears } from '../../../hooks/useAcademicYears';
import { useAsync } from '../../../hooks/useAsync';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getClassCounts, listClasses } from '../../../services/classService';
import type { ClassListParams } from '../../../types/class';
import { ClassFilters, type ClassFilterState } from './ClassFilters';
import { ClassFormModal } from './ClassFormModal';
import { ClassSummaryBand } from './ClassSummaryBand';
import { ClassesTable } from './ClassesTable';

const PAGE_SIZE = 10;

export default function ClassesPage() {
  const { divisions, year } = useSession();
  const years = useAcademicYears();
  const initialFilters: ClassFilterState = { search: '', division: '', status: '', academic_year_id: year?.id ?? '' };
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  // The dashboard links here with ?new=1 to open the Create Class form.
  const [query, setQuery] = useSearchParams();
  const [creating, setCreating] = useState(() => query.get('new') === '1');
  useEffect(() => { if (query.has('new')) setQuery({}, { replace: true }); }, [query, setQuery]);
  const navigate = useNavigate();
  const search = useDebouncedValue(filters.search.trim(), 300);

  const params = useMemo<ClassListParams>(() => ({
    page, page_size: PAGE_SIZE, search: search || undefined, division: filters.division || undefined,
    status: filters.status || undefined, academic_year_id: filters.academic_year_id || undefined,
  }), [page, search, filters.division, filters.status, filters.academic_year_id]);

  const classes = useAsync(useCallback(() => listClasses(params), [params]));
  const counts = useAsync(useCallback(() => getClassCounts(filters.academic_year_id || undefined), [filters.academic_year_id]));

  const hasFilters = Boolean(filters.search || filters.division || filters.status);
  const clear = () => { setFilters(initialFilters); setPage(1); };
  const change = (patch: Partial<ClassFilterState>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };
  const yearLabel = years.options.find((y) => y.value === filters.academic_year_id)?.label ?? '';

  const { data, error, loading, reload } = classes;
  const rows = data && !error ? data.data : null;

  return (
    <PageContainer
      title="Classes"
      description={`Manage ${divisions.join(' and ')} classes, class teachers, and student enrollment.`}
      actions={<>
        <ExportButton label="Export Class List" path="/classes" filters={params} fileName="classes" />
        <Button variant="primary" onClick={() => setCreating(true)}><Icon name="add" />Create Class</Button>
      </>}
    >
      {counts.data && <ClassSummaryBand counts={counts.data} yearLabel={yearLabel} />}
      <ClassFilters value={filters} yearOptions={years.options} onChange={change} onClear={clear} />

      <div className="flex flex-wrap items-center gap-2 px-1">
        <span className="text-sm font-semibold">{data && !error ? `${data.pagination.total} classes` : 'Classes'}</span>
        {counts.data && divisions.length > 1 && <><Badge tone="teal" dot>JHS: {counts.data.jhs}</Badge><Badge tone="orange" dot>SHS: {counts.data.shs}</Badge></>}
      </div>

      <Card className="overflow-hidden p-0">
        {loading && !data && <TableSkeleton label="Loading classes…" avatar={false} />}
        {error && <ErrorState title="Unable to load classes" message={`${error.message} Please try again.`} onRetry={reload} />}
        {rows && rows.length === 0 && (
          <EmptyState title="No classes found" message="Try changing your search or filters."
            action={hasFilters ? <Button variant="primary" onClick={clear}>Clear Filters</Button> : undefined} />
        )}
        {rows && rows.length > 0 && data && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <ClassesTable rows={rows} onChanged={() => { reload(); counts.reload(); }} />
            <div className="border-t border-warm-200">
              <Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="classes" />
            </div>
          </div>
        )}
      </Card>
      {creating && <ClassFormModal onClose={() => setCreating(false)} onSaved={(c) => navigate(`/app/classes/${c.id}`)} />}
    </PageContainer>
  );
}
