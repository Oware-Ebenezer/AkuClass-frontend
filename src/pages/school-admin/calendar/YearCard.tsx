import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { Icon } from '../../../components/ui/Icon';
import { PERIOD_STATUS } from '../../../constants/calendar';
import { useSession } from '../../../context/session';
import { closeYear, createTerm, deleteTerm, deleteYear, updateTerm, updateYear } from '../../../services/academicYearService';
import type { Division } from '../../../types';
import type { AcademicYear, Term } from '../../../types/academicYear';
import { changedFields } from '../../../utils/changes';
import { formatDate } from '../../../utils/format';
import { DatesFormModal } from './DatesFormModal';
import { CloseTermModal, OpenTermModal, OpenYearModal } from './PeriodModals';

type Open = { kind: 'edit' | 'open' | 'close' | 'delete'; term?: Term } | { kind: 'add'; division: Division } | null;
const datesOf = ({ name, start_date, end_date }: AcademicYear | Term) => ({ name, start_date, end_date });
const Status = ({ of: p }: { of: AcademicYear | Term }) => <Badge dot tone={PERIOD_STATUS[p.status].tone}>{PERIOD_STATUS[p.status].label}</Badge>;
const word = (d: Division) => (d === 'JHS' ? 'Term' : 'Semester');

interface Props { year: AcademicYear; /** Every year of the school, to know what may be opened. */ years: AcademicYear[]; onChanged: () => void; }

export function YearCard({ year: y, years, onChanged }: Props) {
  const { managesSchool, divisions } = useSession();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const done = () => { setOpen(null); onChanged(); };
  const term = open && 'term' in open ? open.term : undefined;

  const active = years.find((x) => x.status === 'ACTIVE');
  const hasLast = years.some((x) => x.status !== 'PLANNED' && x.start_date < y.start_date);
  // The backend checks these again (contract §9.5, §9.6).
  const mayOpenYear = !active && (y.status === 'PLANNED' || (y.status === 'CLOSED' && !years.some((x) => x.start_date > y.start_date && x.status !== 'PLANNED')));
  const mayOpenTerm = (t: Term) => {
    const own = y.terms.filter((x) => x.division === t.division);
    return y.status === 'ACTIVE' && !own.some((x) => x.status === 'ACTIVE') && (t.status === 'PLANNED' || !own.some((x) => x.sequence > t.sequence && x.status !== 'PLANNED'));
  };

  const termRow = (t: Term) => (
    <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-warm-100 p-3">
      <div className="min-w-0 text-sm"><b>{t.name}</b><span className="block text-xs text-charcoal-muted">{formatDate(t.start_date)} – {formatDate(t.end_date)}</span></div>
      <div className="flex items-center gap-2">
        <Status of={t} />
        {t.status === 'ACTIVE' && <Button variant="surface" aria-label={`Close ${t.division} ${t.name}`} onClick={() => setOpen({ kind: 'close', term: t })}>Close</Button>}
        {mayOpenTerm(t) && <Button aria-label={`Open ${t.division} ${t.name}${t.status === 'PLANNED' ? '' : ' Again'}`} variant={t.status === 'PLANNED' ? 'primary' : 'surface'} onClick={() => setOpen({ kind: 'open', term: t })}>{t.status === 'PLANNED' ? 'Open' : 'Open Again'}</Button>}
        {y.status !== 'CLOSED' && <ActionMenu label={`More actions for ${t.division} ${t.name}`} trigger="row" actions={[
          { label: 'Edit name and dates', icon: 'edit', run: () => setOpen({ kind: 'edit', term: t }) },
          ...(t.status === 'PLANNED' ? [{ label: 'Delete', icon: 'delete', run: () => setOpen({ kind: 'delete' as const, term: t }) }] : []),
        ]} />}
      </div>
    </li>
  );

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-bold">{y.name}</h2><Status of={y} /></div>
          <p className="mt-1 text-xs text-charcoal-muted">{formatDate(y.start_date)} – {formatDate(y.end_date)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {y.status !== 'CLOSED' && hasLast && <Link to={`/app/calendar/${encodeURIComponent(y.id)}/prepare`} aria-label={`Students and Teachers of ${y.name}`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-pale px-4 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"><Icon name="checklist" size={18} />Students and Teachers</Link>}
          {managesSchool && mayOpenYear && <Button variant={y.status === 'PLANNED' ? 'primary' : undefined} onClick={() => setOpen({ kind: 'open' })}>{y.status === 'PLANNED' ? 'Open Year' : 'Open Again'}</Button>}
          {managesSchool && y.status === 'ACTIVE' && <Button onClick={() => setOpen({ kind: 'close' })}>Close Year</Button>}
          {managesSchool && y.status !== 'CLOSED' && <ActionMenu label={`More actions for ${y.name}`} trigger="row" actions={[
            { label: 'Edit name and dates', icon: 'edit', run: () => setOpen({ kind: 'edit' }) },
            ...(y.status === 'PLANNED' ? [{ label: 'Delete', icon: 'delete', run: () => setOpen({ kind: 'delete' }) }] : []),
          ]} />}
        </div>
      </div>
      <div className={`grid grid-cols-1 gap-5 ${divisions.length > 1 ? 'lg:grid-cols-2' : ''}`}>
        {divisions.map((d) => {
          const terms = y.terms.filter((t) => t.division === d);
          return (
            <section key={d} aria-label={`${y.name} ${d}`} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold tracking-wider text-charcoal-lighter uppercase">{divisions.length > 1 ? `${d} ` : ''}{word(d)}s</h3>
                {y.status !== 'CLOSED' && <button type="button" onClick={() => setOpen({ kind: 'add', division: d })} className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:text-teal-dark"><Icon name="add" size={16} />Add {d === 'JHS' ? 'Term' : 'Semester'}</button>}
              </div>
              {terms.length ? <ul className="space-y-2">{terms.map(termRow)}</ul> : <p className="rounded-lg bg-warm-100 p-3 text-xs text-charcoal-muted">None added yet.</p>}
            </section>
          );
        })}
      </div>

      {open?.kind === 'add' && (() => {
        const sequence = Math.max(0, ...y.terms.filter((t) => t.division === open.division).map((t) => t.sequence)) + 1;
        return <DatesFormModal title={`Add ${open.division} ${word(open.division)}`} nameLabel="Name" hint={`Use the dates GES set, within ${formatDate(y.start_date)} – ${formatDate(y.end_date)}. You can change them later.`}
          initial={{ name: `${word(open.division)} ${sequence}`, start_date: '', end_date: '' }} onClose={close} onSave={async (p) => { await createTerm(y.id, { ...p, division: open.division, sequence }); done(); }} />;
      })()}
      {open?.kind === 'edit' && (
        <DatesFormModal title={`Edit ${term ? `${term.division} ${term.name}` : y.name}`} nameLabel="Name" hint="Records already made are kept when the dates change." initial={datesOf(term ?? y)} onClose={close}
          onSave={async ({ confirm_records_outside, ...p }) => {
            const changes = changedFields(datesOf(term ?? y), p);
            if (Object.keys(changes).length) await (term ? updateTerm(term.id, { ...changes, confirm_records_outside }) : updateYear(y.id, { ...changes, confirm_records_outside }));
            done();
          }} />
      )}
      {open?.kind === 'open' && (term ? <OpenTermModal term={term} onClose={close} onDone={done} /> : <OpenYearModal year={y} hasLast={hasLast} onClose={close} onDone={done} />)}
      {open?.kind === 'close' && term && <CloseTermModal term={term} onClose={close} onDone={done} />}
      {open?.kind === 'close' && !term && (
        <ConfirmModal title={`Close ${y.name}?`} confirm="Close Year" onClose={close} onConfirm={async () => { await closeYear(y.id); done(); }}>
          Its records become history. Until the next year is open, teachers see no classes and students cannot be registered, so prepare the next year first.
        </ConfirmModal>
      )}
      {open?.kind === 'delete' && (
        <ConfirmModal title={`Delete ${term ? `${term.division} ${term.name}` : y.name}?`} confirm="Delete" onClose={close} onConfirm={async () => { await (term ? deleteTerm(term.id) : deleteYear(y.id)); done(); }}>
          {term ? 'Nothing is recorded in it yet.' : 'It is deleted with its terms. This works only while nothing is recorded in it.'} This cannot be undone.
        </ConfirmModal>
      )}
    </Card>
  );
}
