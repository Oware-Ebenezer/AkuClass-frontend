import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageContainer } from '../../../components/layout/PageContainer';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { DetailSkeleton } from '../../../components/ui/Skeleton';
import { useAuth } from '../../../context/auth';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { createYear, listAcademicYears } from '../../../services/academicYearService';
import { DatesFormModal } from './DatesFormModal';
import { YearCard } from './YearCard';

const RECENT = 2;

/** The school's own academic years and terms, with the dates GES sets (contract §9.5, §9.6, §10.17). */
export default function AcademicCalendarPage() {
  const { managesSchool } = useSession();
  const { reloadUser } = useAuth();
  const { data, error, loading, reload } = useAsync(listAcademicYears);
  const [link, setLink] = useSearchParams(); // the dashboard links here with ?new=1
  const [all, setAll] = useState(false);
  const adding = managesSchool && link.get('new') === '1';
  // The header and every other screen follow the active year and terms.
  const changed = () => { reload(); void reloadUser(); };
  const years = data && !error ? data : null;
  const closed = years?.filter((y) => y.status === 'CLOSED') ?? [];
  const shown = years?.filter((y) => all || y.status !== 'CLOSED' || closed.indexOf(y) < RECENT) ?? [];
  const add = <Button variant="primary" onClick={() => setLink({ new: '1' }, { replace: true })}><Icon name="add" />Add Academic Year</Button>;
  // Most schools name a year after the two calendar years it spans.
  const next = years?.length ? Number(years[0].name.slice(0, 4)) + 1 : new Date().getMonth() < 7 ? new Date().getFullYear() - 1 : new Date().getFullYear();

  return (
    <PageContainer title="Academic Calendar" description="Enter the academic year and its terms with the dates GES sets, and open and close them when your school is ready." actions={managesSchool && years?.length ? add : undefined}>
      {!managesSchool && <ReadOnlyNote>You manage the terms of your own division. The academic year is changed by an admin who manages the whole school.</ReadOnlyNote>}
      {loading && !data && <DetailSkeleton label="Loading the calendar…" />}
      {error && <ErrorState title="Unable to load the calendar" message={`${error.message} Please try again.`} onRetry={reload} />}
      {years?.length === 0 && <Card><EmptyState icon="calendar_month" title="No academic year yet" message={managesSchool ? 'Add the current academic year first. Then add its terms and open them.' : 'An admin who manages the whole school adds the academic year.'} action={managesSchool ? add : undefined} /></Card>}
      {years && shown.map((y) => <YearCard key={y.id} year={y} years={years} onChanged={changed} />)}
      {!all && closed.length > RECENT && <Button className="self-center" onClick={() => setAll(true)}>Show {closed.length - RECENT} earlier years</Button>}
      {adding && years && (
        <DatesFormModal title="Add Academic Year" nameLabel="Name" hint="Use the dates GES set for the whole year. You can change them later." initial={{ name: Number.isFinite(next) ? `${next}/${next + 1}` : '', start_date: '', end_date: '' }}
          onClose={() => setLink({}, { replace: true })} onSave={async (p) => { await createYear(p); setLink({}, { replace: true }); changed(); }} />
      )}
    </PageContainer>
  );
}
