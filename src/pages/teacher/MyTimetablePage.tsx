import { useCallback, useState } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PrintButton, PrintDocument } from '../../components/print/Print';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';
import { Icon } from '../../components/ui/Icon';
import { Select } from '../../components/ui/Select';
import { GridSkeleton } from '../../components/ui/Skeleton';
import { useSession } from '../../context/session';
import { useAsync } from '../../hooks/useAsync';
import { getMyTimetable } from '../../services/teachingService';
import { getClassTimetable } from '../../services/timetableService';
import type { MyTimetable } from '../../types/teaching';
import type { ClassTimetable } from '../../types/timetable';
import { TimetableGridPrint } from '../school-admin/timetable/TimetableGridPrint';
import { TimetableMatrix } from '../school-admin/timetable/TimetableMatrix';
import { TimetablePrint } from '../school-admin/timetable/TimetablePrint';
import { NoClasses } from './NoClasses';

function MyWeekPrint({ week, name }: { week: MyTimetable; name: string }) {
  return (
    <PrintDocument landscape title={`Teaching Schedule · ${name}`} subtitle={`${week.entries.length} lessons a week`}>
      <TimetableGridPrint periods={week.periods} cell={(day, period) => week.entries.filter((e) => e.day_of_week === day && e.period_id === period.id).map((e) => (
        <div key={e.id}><div className="font-semibold">{e.subject.name}</div><div>{e.class.name}{e.room ? ` · ${e.room}` : ''}</div></div>
      ))} />
    </PrintDocument>
  );
}

const print = <T,>(data: T | null) => (): Promise<T> => (data ? Promise.resolve(data) : Promise.reject(new Error()));

/** The teacher's own week, or the week of one of their classes. Only admins change timetables (contract §7.6). */
export default function MyTimetablePage() {
  const { myClasses, user } = useSession();
  const [classId, setClassId] = useState('');
  const load = useCallback(async () => (classId ? { classWeek: await getClassTimetable(classId), myWeek: null } : { classWeek: null, myWeek: await getMyTimetable() }), [classId]);
  const { data, error, loading, reload } = useAsync(load);

  if (myClasses.length === 0) return <PageContainer title="My Timetable"><NoClasses /></PageContainer>;

  // The previous choice stays out of sight while the next one loads.
  const shown = data && !error && (data.classWeek?.class.id ?? '') === classId ? data : null;
  const week = shown?.classWeek ?? shown?.myWeek ?? null;
  const clashes = shown?.myWeek ? new Set(shown.myWeek.entries.filter((e) => e.conflict).map((e) => `${e.day_of_week}:${e.period_id}`)).size : 0;
  return (
    <PageContainer title="My Timetable" description="Your lessons for the week, and the timetable of each class you teach."
      actions={shown?.classWeek
        ? <PrintButton<ClassTimetable> label="Print Timetable" load={print(shown.classWeek)} render={(t) => <TimetablePrint timetable={t} />} />
        : <PrintButton<MyTimetable> label="Print Timetable" disabled={!shown} load={print(shown?.myWeek ?? null)} render={(t) => <MyWeekPrint week={t} name={user.displayName} />} />}>
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <Select filled aria-label="Timetable" className="w-64" value={classId} onChange={(e) => setClassId(e.target.value)}
          options={[{ value: '', label: 'My lessons' }, ...myClasses.map((c) => ({ value: c.class.id, label: c.class.name }))]} />
        {week && <span className="text-xs text-charcoal-muted">{week.entries.length} {week.entries.length === 1 ? 'lesson' : 'lessons'} a week</span>}
      </Card>
      {clashes > 0 && (
        <p role="alert" className="flex items-start gap-3 rounded-xl bg-danger-pale p-4 text-sm">
          <Icon name="report_problem" className="shrink-0 text-danger" />
          <span><b className="text-danger">You are booked in two classes at once {clashes === 1 ? 'in 1 period' : `in ${clashes} periods`}.</b> Ask your school admin to change the timetable.</span>
        </p>
      )}
      <Card className="overflow-hidden p-0">
        {loading && !shown && <GridSkeleton label="Loading timetable…" />}
        {error && <ErrorState title="Unable to load this timetable" message={`${error.message} Please try again.`} onRetry={reload} />}
        {week && week.entries.length === 0 && <EmptyState icon="calendar_month" title="No lessons scheduled" message="Lessons appear here once your school admin adds them." />}
        {shown?.classWeek && shown.classWeek.entries.length > 0 && <TimetableMatrix data={shown.classWeek} />}
        {shown?.myWeek && shown.myWeek.entries.length > 0 && <TimetableMatrix data={shown.myWeek} under={(e) => e.class.name} />}
      </Card>
    </PageContainer>
  );
}
