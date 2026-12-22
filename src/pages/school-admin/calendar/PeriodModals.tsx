import { useCallback, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { useAsync } from '../../../hooks/useAsync';
import { closeTerm, getClosingCheck, getTermTeaching, openTerm, openYear } from '../../../services/academicYearService';
import { getPreparation } from '../../../services/preparationService';
import type { AcademicYear, Term } from '../../../types/academicYear';

interface Props { onClose: () => void; onDone: () => void; }
type State = { loading: boolean; error: { message: string } | null };
/** What to look at before confirming. A failure here never blocks the change. */
const Check = ({ state, children }: { state: State; children: ReactNode }) => (
  <div className="mt-3">{state.loading ? <TextSkeleton label="Checking…" lines={3} /> : state.error ? <p className="text-xs text-danger">The check could not be loaded. {state.error.message}</p> : children}</div>
);
const list = 'max-h-56 space-y-2 overflow-y-auto rounded-lg bg-warm-100 p-3 text-xs';

export function CloseTermModal({ term, onClose, onDone }: Props & { term: Term }) {
  const check = useAsync(useCallback(() => getClosingCheck(term.id), [term.id]));
  const { missing_results: missing = [], not_released: unreleased = [] } = check.data ?? {};
  const byClass = new Map<string, string[]>();
  missing.forEach((m) => byClass.set(m.class.name, [...(byClass.get(m.class.name) ?? []), `${m.subject.name} (${m.students - m.entered} missing)`]));
  return (
    <ConfirmModal title={`Close ${term.name}?`} confirm="Close Term" onClose={onClose} onConfirm={async () => { await closeTerm(term.id); onDone(); }}>
      Teachers can no longer take registers or change results for this term. An admin can still correct a single result, with a reason.
      <Check state={check}>
        {!missing.length && !unreleased.length ? <p className="rounded-lg bg-teal-pale p-3 text-xs">Every result is entered and published.</p> : (
          <div className="space-y-3">
            {missing.length > 0 && <div><p className="mb-1 font-semibold text-charcoal">Results still missing</p><ul className={list}>{[...byClass].map(([name, subjects]) => <li key={name}><b>{name}</b>: {subjects.join(', ')}</li>)}</ul></div>}
            {unreleased.length > 0 && <div><p className="mb-1 font-semibold text-charcoal">Not yet published to students</p><p className={list}>{unreleased.map((c) => c.name).join(', ')}</p></div>}
            <p>You can close the term anyway. Results can still be published afterwards.</p>
          </div>
        )}
      </Check>
    </ConfirmModal>
  );
}

export function OpenTermModal({ term, onClose, onDone }: Props & { term: Term }) {
  const teaching = useAsync(useCallback(() => getTermTeaching(term.id), [term.id]));
  const again = term.status === 'CLOSED';
  const name = (t: { display_name: string; active: boolean } | null) => (!t ? <b className="text-danger">no teacher</b> : t.active ? t.display_name : <><s>{t.display_name}</s> <b className="text-danger">no longer active</b></>);
  return (
    <ConfirmModal title={`Open ${term.name}${again ? ' again' : ''}?`} confirm="Open Term" onClose={onClose} onConfirm={async () => { await openTerm(term.id); onDone(); }}>
      {again ? 'Teachers can take registers and enter results for this term again.' : 'Registers and results can be entered from now on. Every teacher is notified of the classes and subjects they teach.'}
      {!again && <Check state={teaching}>
        <p className="mb-1 font-semibold text-charcoal">Is this still right?</p>
        {teaching.data?.length ? (
          <ul className={list}>
            {teaching.data.map((c) => (
              <li key={c.class.id}><Link to={`/app/classes/${encodeURIComponent(c.class.id)}`} className="font-bold hover:text-teal">{c.class.name}</Link>: class teacher {name(c.class_teacher)}
                {c.subjects.length ? c.subjects.map((s) => <span key={s.subject.id} className="block pl-3">{s.subject.name}: {name(s.teacher)}</span>) : <span className="block pl-3 text-danger">No subjects yet</span>}</li>
            ))}
          </ul>
        ) : <p className={list}>There are no classes yet.</p>}
        <p className="mt-2 text-xs text-charcoal-muted">Change a teacher on the class’s own page, now or later.</p>
      </Check>}
    </ConfirmModal>
  );
}

export function OpenYearModal({ year, hasLast, onClose, onDone }: Props & { year: AcademicYear; /** There is a year to carry over from. */ hasLast: boolean }) {
  const again = year.status === 'CLOSED';
  const prep = useAsync(useCallback(() => getPreparation(year.id), [year.id]));
  const classes = prep.data?.classes ?? [];
  const students = classes.reduce((n, c) => n + c.students, 0);
  const waiting = students - classes.reduce((n, c) => n + c.students_decided, 0);
  const unconfirmed = classes.filter((c) => !c.teaching_confirmed).length;
  return (
    <ConfirmModal title={`Open ${year.name}${again ? ' again' : ''}?`} confirm="Open Year" onClose={onClose} onConfirm={async () => { await openYear(year.id); onDone(); }}>
      {again || !hasLast ? 'It becomes the active academic year for the whole school.' : 'It becomes the active academic year. Students move to their new classes, and teachers to the classes confirmed for them.'}
      {!again && hasLast && <Check state={prep}>
        <ul className={list}>
          <li>{waiting ? <><b className="text-danger">{waiting.toLocaleString()} of {students.toLocaleString()} students</b> have no decision yet. They will have no class until you place them.</> : 'Every student has a decision.'}</li>
          <li>{unconfirmed ? <><b className="text-danger">{unconfirmed} of {classes.length} classes</b> have no confirmed teachers yet. They start without any.</> : 'The teachers of every class are confirmed.'}</li>
        </ul>
        {(waiting > 0 || unconfirmed > 0) && <p className="mt-2">You can open the year now and finish afterwards, or <Link to={`/app/calendar/${encodeURIComponent(year.id)}/prepare`} className="font-semibold text-teal hover:text-teal-dark">prepare it first</Link>.</p>}
      </Check>}
    </ConfirmModal>
  );
}
