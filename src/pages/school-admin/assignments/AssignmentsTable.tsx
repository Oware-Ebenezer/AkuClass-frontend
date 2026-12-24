import { Link } from 'react-router-dom';
import { Avatar } from '../../../components/ui/Avatar';
import { Table, type Column } from '../../../components/ui/Table';
import type { AssignmentListItem } from '../../../types/assignment';
import { formatDate, formatTimeOfDay, percent, relativeDay } from '../../../utils/format';
import { AssignmentActions } from './AssignmentActions';
import { AssignmentStatusBadge, CategoryBadge } from './AssignmentBadges';

function Deadline({ a }: { a: AssignmentListItem }) {
  const urgent = a.status === 'PUBLISHED' && ['Today', 'Tomorrow'].includes(relativeDay(a.deadline));
  const note = a.status === 'DRAFT' ? 'Not published' : a.status === 'CLOSED' ? 'Closed' : `${relativeDay(a.deadline)} · ${formatTimeOfDay(a.deadline)}`;
  return (
    <div className="flex flex-col">
      <span className="font-semibold">{formatDate(a.deadline)}</span>
      <span className={`text-xs ${urgent ? 'font-semibold text-orange-dark' : 'text-charcoal-muted'}`}>{note}</span>
    </div>
  );
}

function Progress({ a }: { a: AssignmentListItem }) {
  if (a.status === 'DRAFT') return <span className="text-xs text-charcoal-muted">Not published</span>;
  const pct = percent(a.received_count, a.expected_count);
  return (
    <div className="flex w-40 flex-col gap-1">
      <div className="flex justify-between text-[11px]"><b>{a.received_count} / {a.expected_count}</b><b className="text-teal">{pct}%</b></div>
      <div className="h-1.5 overflow-hidden rounded-full bg-warm-100"><div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

const columnsFor = (onChanged: () => void): Column<AssignmentListItem>[] => [
  { key: 'title', header: 'Assignment', render: (a) => (
    <div className="flex max-w-sm flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2"><Link to={`/app/assignments/${a.id}`} className="font-semibold hover:text-teal">{a.title}</Link><CategoryBadge category={a.category} /></div>
      <span className="text-xs text-charcoal-muted">{a.published_at ? `Assigned ${formatDate(a.published_at)}` : 'Draft'} · {a.max_score} marks</span>
    </div>
  ) },
  { key: 'subject', header: 'Subject', className: 'whitespace-nowrap', render: (a) => (
    <div className="flex items-center gap-2">{a.subject.code && <span className="rounded bg-warm-100 px-2 py-0.5 text-[11px] font-bold">{a.subject.code}</span>}<span className="text-xs font-medium">{a.subject.name}</span></div>
  ) },
  { key: 'class', header: 'Class', className: 'whitespace-nowrap', render: (a) => <span className="rounded-md bg-warm-100 px-2.5 py-1 text-[11px] font-bold">{a.class.name}</span> },
  { key: 'teacher', header: 'Teacher', className: 'whitespace-nowrap', render: (a) => a.teacher ? <div className="flex items-center gap-2"><Avatar name={a.teacher.display_name} size={28} /><span className="text-xs font-medium">{a.teacher.display_name}</span></div> : <span className="text-charcoal-muted">—</span> },
  { key: 'deadline', header: 'Deadline', className: 'whitespace-nowrap', render: (a) => <Deadline a={a} /> },
  { key: 'progress', header: 'Submissions', render: (a) => <Progress a={a} /> },
  { key: 'status', header: 'Status', className: 'whitespace-nowrap', render: (a) => <AssignmentStatusBadge status={a.status} /> },
  { key: 'actions', header: 'Actions', className: 'text-right whitespace-nowrap', render: (a) => (
    <div className="inline-flex items-center gap-1">
      <Link to={`/app/assignments/${a.id}`} className="rounded-md bg-teal-pale px-3 py-1 text-[11px] font-bold text-teal-dark transition-colors hover:bg-teal hover:text-white">View</Link>
      <AssignmentActions assignment={a} onChanged={onChanged} />
    </div>
  ) },
];

export const AssignmentsTable = ({ rows, onChanged }: { rows: AssignmentListItem[]; onChanged: () => void }) => <Table columns={columnsFor(onChanged)} rows={rows} getRowKey={(a) => a.id} />;
