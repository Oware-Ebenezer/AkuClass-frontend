import { useCallback, useMemo, useState } from 'react';
import type { Division } from '../../../types';
import type { MyClass } from '../../../types/teaching';
import { PageContainer } from '../../../components/layout/PageContainer';
import { ExportButton } from '../../../components/ExportButton';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getAssignmentCounts, listAssignments } from '../../../services/assignmentService';
import { listClasses } from '../../../services/classService';
import { listSubjects } from '../../../services/subjectService';
import { subjectOptions } from '../../../utils/subjects';
import type { AssignmentListParams } from '../../../types/assignment';
import { AssignmentFilters, type AssignmentFilterState } from './AssignmentFilters';
import { AssignmentSummaryBand } from './AssignmentSummaryBand';
import { AssignmentsTable } from './AssignmentsTable';
import { CreateAssignmentModal } from './CreateAssignmentModal';

const PAGE_SIZE = 10;
/** The different subjects a teacher teaches: the school's subject list is for admins (contract §7.6). */
const subjectsIn = (classes: MyClass[]) => [...new Map(classes.flatMap((c) => c.subjects.map((s) => [s.subject.id, { ...s.subject, level: c.class.division }]))).values()];
const initialFilters: AssignmentFilterState = { search: '', class_id: '', subject_id: '', status: '', due: '' };

export default function AssignmentsPage() {
  const { divisions, year, isTeacher, myClasses } = useSession();
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const search = useDebouncedValue(filters.search.trim(), 300);

  const params = useMemo<AssignmentListParams>(() => ({
    page, page_size: PAGE_SIZE, search: search || undefined, class_id: filters.class_id || undefined, subject_id: filters.subject_id || undefined,
    status: filters.status || undefined, due: filters.due || undefined,
  }), [page, search, filters.class_id, filters.subject_id, filters.status, filters.due]);

  const list = useAsync(useCallback(() => listAssignments(params), [params]));
  const counts = useAsync(getAssignmentCounts);
  const classes = useAsync(useCallback(() => listClasses({ page: 1, page_size: 100, academic_year_id: year?.id, status: 'ACTIVE' }), [year?.id]));
  const subjects = useAsync(useCallback((): Promise<{ id: string; name: string; level: Division }[]> => (isTeacher ? Promise.resolve(subjectsIn(myClasses)) : listSubjects()), [isTeacher, myClasses]));
  const canCreate = !isTeacher || myClasses.some((c) => c.subjects.length > 0);

  const hasFilters = Boolean(filters.search || filters.class_id || filters.subject_id || filters.status || filters.due);
  const clear = () => { setFilters(initialFilters); setPage(1); };
  const change = (patch: Partial<AssignmentFilterState>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };
  const saved = () => { setCreating(false); list.reload(); counts.reload(); };

  const { data, error, loading, reload } = list;
  const rows = data && !error ? data.data : null;
  const classList = classes.data?.data ?? [];

  return (
    <PageContainer
      title="Assignments"
      description={isTeacher ? 'Set work for the subjects you teach, follow submissions and mark them.' : `Create, schedule, monitor submissions, and grade assignments across ${divisions.join(' and ')} classes.`}
      actions={<>
        {!isTeacher && <ExportButton label="Export Task Log" path="/assignments" filters={params} fileName="assignments" />}
        {canCreate && <Button variant="primary" onClick={() => setCreating(true)}><Icon name="add" />Create Assignment</Button>}
      </>}
    >
      {counts.data && <AssignmentSummaryBand counts={counts.data} />}
      <AssignmentFilters value={filters} classOptions={classList.map((c) => ({ value: c.id, label: c.name }))} subjectOptions={subjectOptions(subjects.data ?? [])} onChange={change} onClear={clear} />
      <div className="px-1 text-sm font-semibold">{data && !error ? `${data.pagination.total} assignments` : 'Assignments'}</div>

      <Card className="overflow-hidden p-0">
        {loading && !data && <TableSkeleton label="Loading assignments…" avatar={false} />}
        {error && <ErrorState title="Unable to load assignments" message={`${error.message} Please try again.`} onRetry={reload} />}
        {rows && rows.length === 0 && (
          <EmptyState title={hasFilters || !isTeacher ? 'No assignments found' : 'No assignments yet'} message={hasFilters || !isTeacher ? 'Try changing your search or filters.' : 'Work you set for your classes appears here.'} action={hasFilters ? <Button variant="primary" onClick={clear}>Clear Filters</Button> : undefined} />
        )}
        {rows && rows.length > 0 && data && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <AssignmentsTable rows={rows} onChanged={() => { reload(); counts.reload(); }} />
            <div className="border-t border-warm-200"><Pagination pagination={data.pagination} onPageChange={setPage} itemLabel="assignments" /></div>
          </div>
        )}
      </Card>
      {creating && <CreateAssignmentModal classes={classList} myClasses={isTeacher ? myClasses : undefined} onClose={() => setCreating(false)} onSaved={saved} />}
    </PageContainer>
  );
}
