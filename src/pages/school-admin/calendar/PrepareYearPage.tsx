import { useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { PageContainer } from '../../../components/layout/PageContainer';
import { Badge } from '../../../components/ui/Badge';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { StatTile } from '../../../components/ui/StatTile';
import { Table, type Column } from '../../../components/ui/Table';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { getPreparation } from '../../../services/preparationService';
import type { PreparationClass } from '../../../types/calendar';
import { StudentOutcomes } from './StudentOutcomes';
import { TeachingForm } from './TeachingForm';

/** Decides what continues from last year: students and teachers, class by class (contract §10.21). */
export default function PrepareYearPage() {
  const { yearId = '' } = useParams();
  const { year: active } = useSession();
  const [query, setQuery] = useSearchParams();
  const { data, error, loading, reload } = useAsync(useCallback(() => getPreparation(yearId), [yearId]));
  const isOpen = active?.id === yearId;
  const current = data?.classes.find((c) => c.class.id === query.get('class_id'));
  const part = query.get('part');
  const saved = () => { setQuery({}); reload(); };

  const go = (c: PreparationClass, to: 'students' | 'teachers', done: boolean) => (
    <button type="button" onClick={() => setQuery({ class_id: c.class.id, part: to })} aria-label={`${to === 'students' ? 'Students' : 'Teachers'} of ${c.class.name}`}
      className={`rounded-md px-3 py-1 text-[11px] font-bold transition-colors ${done ? 'bg-warm-100 hover:bg-warm-200' : 'bg-orange text-on-orange hover:bg-orange-light'}`}>{done ? 'Review' : 'Decide'}</button>
  );
  const columns: Column<PreparationClass>[] = [
    { key: 'class', header: 'Class', className: 'whitespace-nowrap', render: (c) => <b className="font-semibold">{c.class.name}</b> },
    ...(data?.previous_year ? [{ key: 'students', header: `Students of ${data.previous_year.name}`, className: 'whitespace-nowrap', render: (c: PreparationClass) => (c.students === 0 ? <span className="text-charcoal-muted">None</span> : (
      <div className="flex items-center gap-3"><Badge dot tone={c.students_decided === c.students ? 'teal' : 'orange'}>{c.students_decided} of {c.students} decided</Badge>{go(c, 'students', c.students_decided === c.students)}</div>
    )) }] : []),
    { key: 'teachers', header: `Teachers for ${data?.academic_year.name ?? ''}`, className: 'whitespace-nowrap', render: (c) => (
      <div className="flex items-center gap-3"><Badge dot tone={c.teaching_confirmed ? 'teal' : 'orange'}>{c.teaching_confirmed ? 'Confirmed' : 'Not confirmed'}</Badge>{go(c, 'teachers', c.teaching_confirmed)}</div>
    ) },
  ];
  const classes = data?.classes ?? [];
  const sum = (f: (c: PreparationClass) => number) => classes.reduce((n, c) => n + f(c), 0);
  const eyebrow = <><Link to="/app/calendar" className="hover:text-teal">Academic Calendar</Link><Icon name="chevron_right" size={14} />{current
    ? <><button type="button" onClick={() => setQuery({})} className="uppercase hover:text-teal">{data?.academic_year.name}</button><Icon name="chevron_right" size={14} /><span className="text-charcoal">{current.class.name}</span></>
    : <span className="text-charcoal">{data?.academic_year.name ?? 'New year'}</span>}</>;

  if (data && !error && current && part === 'students' && data.previous_year) return (
    <PageContainer eyebrow={eyebrow} title={`${current.class.name}: Students`} description={`Where each student of ${data.previous_year.name} goes in ${data.academic_year.name}.`}>
      <StudentOutcomes yearId={yearId} classId={current.class.id} isOpen={isOpen} onSaved={saved} />
    </PageContainer>
  );
  if (data && !error && current && part === 'teachers') return (
    <PageContainer eyebrow={eyebrow} title={`${current.class.name}: Teachers`} description={`Who teaches this class in ${data.academic_year.name}.${data.previous_year ? ` ${data.previous_year.name} is filled in.` : ''}`}>
      <TeachingForm yearId={yearId} cls={current.class} locked={isOpen && current.teaching_confirmed} isOpen={isOpen} onSaved={saved} />
    </PageContainer>
  );
  return (
    <PageContainer eyebrow={eyebrow} title={data ? `Prepare ${data.academic_year.name}` : 'Prepare the New Year'}
      description={isOpen ? 'This year is open. What you save here takes effect at once.' : 'Decide class by class. Nothing changes for anyone until the year is opened.'}>
      {error && <Card><ErrorState title="Unable to load the preparation" message={error.message} onRetry={error.status === 404 ? undefined : reload} /></Card>}
      {data && !error && data.previous_year && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatTile label={isOpen ? 'Students not placed' : 'Students to decide'} icon="school" value={(sum((c) => c.students) - sum((c) => c.students_decided)).toLocaleString()} aside={`of ${sum((c) => c.students).toLocaleString()}`} />
          <StatTile label="Classes without confirmed teachers" icon="person_apron" value={classes.filter((c) => !c.teaching_confirmed).length} aside={`of ${classes.length}`} />
        </div>
      )}
      <Card className="overflow-hidden p-0">
        {loading && !data && <TableSkeleton label="Loading classes…" avatar={false} />}
        {data && !error && (classes.length ? <Table columns={columns} rows={classes} getRowKey={(c) => c.class.id} /> : <EmptyState icon="meeting_room" title="No classes yet" message="Add the classes of your school first." />)}
      </Card>
    </PageContainer>
  );
}
