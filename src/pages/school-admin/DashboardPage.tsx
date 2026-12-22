import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/ErrorState';
import { useSession } from '../../context/session';
import { useAsync } from '../../hooks/useAsync';
import { getDashboardSummary } from '../../services/dashboardService';
import { QuickActions } from './dashboard/QuickActions';
import { SetupSteps } from './dashboard/SetupSteps';
import { SummaryCards } from './dashboard/SummaryCards';
import { AttendanceOverview } from './dashboard/AttendanceOverview';
import { AnnouncementsList } from './dashboard/AnnouncementsList';
import { UpcomingEvents } from './dashboard/UpcomingEvents';
import { RecentActivity } from './dashboard/RecentActivity';

export default function DashboardPage() {
  const { data, error, loading, reload } = useAsync(getDashboardSummary);
  const { year } = useSession();

  const actions = data && (
    <>
      {data.term.inSession && (
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-pale px-3 py-1.5 text-xs font-semibold">
          <span className="size-2 rounded-full bg-orange" />
          {data.term.name} in Session · Week {data.term.week}
        </span>
      )}
      <Button variant="icon" aria-label="Refresh dashboard" onClick={reload}><Icon name="refresh" /></Button>
    </>
  );

  // Without an open year there is nothing to sum up yet.
  if (!year) return <PageContainer title="Dashboard" description="Get your school ready."><SetupSteps /><QuickActions /></PageContainer>;
  return (
    <PageContainer title="Dashboard" description="Overview of your school's activity and performance." actions={actions}>
      <SetupSteps />
      {loading && <DashboardSkeleton />}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {data && (
        <>
          <QuickActions />
          <SummaryCards data={data} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <AttendanceOverview data={data.attendanceToday} />
              <AnnouncementsList items={data.announcements} />
            </div>
            <div className="space-y-6 lg:col-span-4">
              <UpcomingEvents items={data.events} />
              <RecentActivity items={data.activity} />
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
