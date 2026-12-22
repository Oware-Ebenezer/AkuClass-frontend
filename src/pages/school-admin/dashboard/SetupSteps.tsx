import { Link } from 'react-router-dom';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';
import { useSession } from '../../../context/session';
import { useAsync } from '../../../hooks/useAsync';
import { listAcademicYears } from '../../../services/academicYearService';

/** What is left before the school can work: an open year and an open term. Shows nothing once both are open. */
export function SetupSteps() {
  const { year, terms, divisions, managesSchool } = useSession();
  const years = useAsync(listAcademicYears);
  const waiting = divisions.filter((d) => !terms.some((t) => t.division === d));
  if (!years.data || years.error || (year && !waiting.length)) return null;
  const isNew = !years.data.some((y) => y.status === 'CLOSED') && !terms.length;
  const next = years.data.find((y) => y.id === year?.id) ?? years.data.findLast((y) => y.status === 'PLANNED');
  const ready = divisions.every((d) => next?.terms.some((t) => t.division === d && t.status !== 'CLOSED'));
  const steps = [
    { label: 'Add the academic year', done: Boolean(next), whole: true },
    { label: 'Open the year', done: Boolean(year), whole: true },
    { label: divisions.includes('SHS') ? divisions.length > 1 ? 'Add the terms and semesters' : 'Add the semesters' : 'Add the terms', done: ready },
    { label: `Open the current one${divisions.length > 1 && waiting.length < divisions.length ? ` for ${waiting.join(' and ')}` : ''}`, done: !waiting.length },
  ];
  const now = steps.findIndex((s) => !s.done);
  return (
    <Card className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Icon name="flag" className="text-teal" />{isNew ? 'Set Up Your School' : 'Start the Next Period'}</h2>
        <p className="mt-1 text-xs text-charcoal-muted">{year ? 'Registers and results need an open term.' : 'Students can be registered once an academic year is open. Use the dates GES sets.'}</p>
      </div>
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.label} className={`flex items-center gap-2 rounded-lg p-3 text-sm ${i === now ? 'bg-orange-pale font-semibold' : 'bg-warm-100'}`}>
            <Icon name={s.done ? 'check_circle' : 'radio_button_unchecked'} size={20} className={s.done ? 'text-teal' : 'text-charcoal-muted'} /><span>{s.label}<span className="sr-only">{s.done ? ' (done)' : ''}</span></span>
          </li>
        ))}
      </ol>
      {steps[now]?.whole && !managesSchool ? <p className="text-xs text-charcoal-muted">An admin who manages the whole school does the next step.</p>
        : <Link to={now === 0 ? '/app/calendar?new=1' : '/app/calendar'} className="inline-flex h-10 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-semibold text-on-orange hover:bg-orange-light">{now === 0 ? 'Add Academic Year' : 'Open Academic Calendar'}</Link>}
    </Card>
  );
}
