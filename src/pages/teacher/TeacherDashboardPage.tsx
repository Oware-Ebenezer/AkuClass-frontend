import type { ReactNode } from 'react';
import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '../../components/layout/PageContainer';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CardTitle } from '../../components/ui/DetailField';
import { ErrorState } from '../../components/ui/ErrorState';
import { Icon } from '../../components/ui/Icon';
import { DashboardSkeleton, TextSkeleton } from '../../components/ui/Skeleton';
import { StatTile } from '../../components/ui/StatTile';
import { useSession } from '../../context/session';
import { useAsync } from '../../hooks/useAsync';
import { listMyAnnouncements } from '../../services/announcementService';
import { getTeacherDashboard } from '../../services/teachingService';
import type { TeacherDashboard } from '../../types/teaching';
import { formatDate, percent, relativeDay } from '../../utils/format';
import { NoClasses } from './NoClasses';

const id = encodeURIComponent;
const ROW = 'flex items-center justify-between gap-3 rounded-lg bg-warm-100 p-3';
const Go = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className="shrink-0 text-xs font-semibold text-teal hover:text-teal-dark">{children}</Link>;
const Quiet = ({ children }: { children: ReactNode }) => <p className="rounded-lg bg-warm-100 p-4 text-sm text-charcoal-muted">{children}</p>;

function Section({ icon, title, aside, children }: { icon: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return <Card className="space-y-4"><div className="flex items-center justify-between gap-2"><CardTitle icon={icon}>{title}</CardTitle>{aside}</div>{children}</Card>;
}

const Lessons = ({ d }: { d: TeacherDashboard }) => (
  <Section icon="schedule" title="Today’s Lessons" aside={<Go to="/app/timetable">Full timetable</Go>}>
    {d.lessons.length === 0 ? <Quiet>You have no lessons today.</Quiet> : (
      <ol className="space-y-2">
        {d.lessons.map((l) => (
          <li key={`${l.period.id}:${l.class.id}`} className={ROW}>
            <div className="flex min-w-0 items-center gap-4">
              <span className="w-24 shrink-0 text-xs text-charcoal-muted"><b className="block text-charcoal">{l.period.label}</b>{l.period.start_time} – {l.period.end_time}</span>
              <span className="min-w-0"><b className="block truncate text-sm">{l.subject.name}</b><span className="text-xs text-charcoal-muted">{l.class.name}{l.room && ` · ${l.room}`}</span></span>
            </div>
            <Go to={`/app/classes/${id(l.class.id)}`}>Open class</Go>
          </li>
        ))}
      </ol>
    )}
  </Section>
);

const Results = ({ d }: { d: TeacherDashboard }) => (
  <Section icon="grade" title="Results This Term">
    {d.results.length === 0 ? <Quiet>You teach no subjects this term.</Quiet> : (
      <ul className="space-y-2">
        {d.results.map((r) => {
          const pct = percent(r.entered, r.students);
          return (
            <li key={`${r.class.id}:${r.subject.id}`} className={ROW}>
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="truncate text-sm"><b>{r.subject.name}</b> <span className="text-charcoal-muted">· {r.class.name} · {r.term.name}</span></p>
                <div className="flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-warm-200"><div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} /></div>
                  <span className="text-xs text-charcoal-muted">{r.entered} of {r.students} entered</span>
                </div>
              </div>
              {r.released && <Badge tone="teal">Published</Badge>}
              <Go to={`/app/results?class_id=${id(r.class.id)}&subject_id=${id(r.subject.id)}`}>{r.released || r.entered === r.students ? 'View' : 'Enter results'}</Go>
            </li>
          );
        })}
      </ul>
    )}
  </Section>
);

const Registers = ({ d }: { d: TeacherDashboard }) => (
  <Section icon="fact_check" title="Today’s Register">
    <ul className="space-y-2">
      {d.roll_calls.map((c) => (
        <li key={c.class.id} className={ROW}>
          <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">{c.class.name}<Badge tone={c.session_id ? 'teal' : 'orange'}>{c.session_id ? 'Taken' : 'Not taken'}</Badge></span>
          <Go to={`/app/attendance?class_id=${id(c.class.id)}`}>{c.session_id ? 'View' : 'Take roll call'}</Go>
        </li>
      ))}
    </ul>
  </Section>
);

const ToMark = ({ d }: { d: TeacherDashboard }) => (
  <Section icon="assignment" title="Work to Mark" aside={<Go to="/app/assignments">All assignments</Go>}>
    {d.to_mark.assignments.length === 0 ? <Quiet>Nothing is waiting for a mark.</Quiet> : (
      <ul className="space-y-2">
        {d.to_mark.assignments.map((a) => (
          <li key={a.id} className={ROW}>
            <div className="min-w-0">
              <Link to={`/app/assignments/${id(a.id)}`} className="block truncate text-sm font-semibold hover:text-teal">{a.title}</Link>
              <span className="text-xs text-charcoal-muted">{a.class.name} · Due {relativeDay(a.deadline)}</span>
            </div>
            <Badge tone="orange">{a.waiting} to mark</Badge>
          </li>
        ))}
      </ul>
    )}
  </Section>
);

const latest = () => listMyAnnouncements({ page: 1, page_size: 3 });
function Announcements() {
  const { data, error, loading, reload } = useAsync(latest);
  return (
    <Section icon="campaign" title="Announcements" aside={<Go to="/app/announcements">View all</Go>}>
      {loading && !data && <TextSkeleton label="Loading announcements…" lines={3} />}
      {error && <Quiet>Announcements could not be loaded. <button type="button" className="font-semibold text-teal" onClick={reload}>Try again</button></Quiet>}
      {data && !error && (data.data.length === 0 ? <Quiet>No announcements for you yet.</Quiet> : (
        <ul className="space-y-2">
          {data.data.map((a) => (
            <li key={a.id} className={ROW}>
              <div className="min-w-0">
                <Link to={`/app/announcements?announcement=${id(a.id)}`} className="block truncate text-sm font-semibold hover:text-teal">{a.title}</Link>
                <span className="text-xs text-charcoal-muted">{a.author.display_name} · {formatDate(a.published_at ?? a.created_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      ))}
    </Section>
  );
}

export default function TeacherDashboardPage() {
  const { myClasses } = useSession();
  const none = myClasses.length === 0;
  const { data: d, error, loading, reload } = useAsync(useCallback((): Promise<TeacherDashboard | null> => (none ? Promise.resolve(null) : getTeacherDashboard()), [none]));
  const left = d?.roll_calls.filter((c) => !c.session_id).length ?? 0;
  return (
    <PageContainer title="Dashboard" description={d ? formatDate(d.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Your lessons and work for today.'}
      actions={!none && <Button variant="icon" aria-label="Refresh dashboard" disabled={loading} onClick={reload}><Icon name="refresh" /></Button>}>
      {none && <><NoClasses /><Announcements /></>}
      {!none && loading && !d && <DashboardSkeleton />}
      {error && <ErrorState message={error.message} onRetry={reload} />}
      {d && !error && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="My Classes" icon="meeting_room" value={myClasses.length} />
            <StatTile label="Lessons Today" icon="schedule" value={d.lessons.length} />
            <StatTile label="Work to Mark" icon="assignment" value={d.to_mark.total} aside={d.to_mark.total === 1 ? 'submission' : 'submissions'} />
            <StatTile label="Registers Left" icon="fact_check" value={d.roll_calls.length ? left : '—'} aside={d.roll_calls.length ? 'today' : 'Not a class teacher'} />
          </div>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7"><Lessons d={d} /><Results d={d} /></div>
            <div className="space-y-6 lg:col-span-5">{d.roll_calls.length > 0 && <Registers d={d} />}<ToMark d={d} /><Announcements /></div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
