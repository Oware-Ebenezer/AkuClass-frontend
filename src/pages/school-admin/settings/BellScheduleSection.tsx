import { useState, type FormEvent } from 'react';
import { Badge, type BadgeTone } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { useSession } from '../../../context/session';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { TableSkeleton } from '../../../components/ui/Skeleton';
import { Modal } from '../../../components/ui/Modal';
import { Select } from '../../../components/ui/Select';
import { useAsync } from '../../../hooks/useAsync';
import { ApiError } from '../../../services/apiClient';
import { createPeriod, deletePeriod, listPeriods, updatePeriod } from '../../../services/timetableService';
import type { Period, PeriodKind } from '../../../types/timetable';
import { SaveNote, SettingsSection } from './SettingsSection';

const KIND: Record<PeriodKind, { label: string; tone: BadgeTone }> = {
  LESSON: { label: 'Lesson', tone: 'teal' },
  BREAK: { label: 'Break', tone: 'orange' },
  ASSEMBLY: { label: 'Assembly', tone: 'neutral' },
  ACTIVITY: { label: 'Activity', tone: 'neutral' },
};
const kindOptions = (Object.keys(KIND) as PeriodKind[]).map((k) => ({ value: k, label: KIND[k].label }));
const minutes = (p: Period) => {
  const [sh, sm] = p.start_time.split(':').map(Number);
  const [eh, em] = p.end_time.split(':').map(Number);
  return eh * 60 + em - (sh * 60 + sm);
};

type Editing = { period: Period | null }; // null period = adding a new one

function PeriodForm({ editing, onClose, onSaved }: { editing: Editing; onClose: () => void; onSaved: () => void }) {
  const p = editing.period;
  const [label, setLabel] = useState(p?.label ?? '');
  const [kind, setKind] = useState<PeriodKind>(p?.kind ?? 'LESSON');
  const [start, setStart] = useState(p?.start_time ?? '');
  const [end, setEnd] = useState(p?.end_time ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true); setError(null);
    // sort_order follows the clock; the backend keeps it in step with the times.
    const payload = { label, kind, start_time: start, end_time: end, sort_order: p?.sort_order ?? 0 };
    try {
      if (p) await updatePeriod(p.id, payload); else await createPeriod(payload);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the period. Please try again.');
      setSaving(false);
    }
  };

  return (
    <Modal open title={p ? `Edit ${p.label}` : 'Add period'} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button type="submit" form="period-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : 'Save period'}</Button></>}>
      <form id="period-form" className="flex flex-col gap-4" onSubmit={submit}>
        <Input label="Name" name="label" required maxLength={40} placeholder="e.g. Period 8" value={label} onChange={(e) => setLabel(e.target.value)} />
        <Select label="Type" name="kind" options={kindOptions} value={kind} onChange={(e) => setKind(e.target.value as PeriodKind)} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Starts" name="start_time" type="time" required value={start} onChange={(e) => setStart(e.target.value)} />
          <Input label="Ends" name="end_time" type="time" required value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <p className="text-xs text-charcoal-muted">Only lesson periods can hold timetable entries. Periods may not overlap.</p>
        <SaveNote error={error} />
      </form>
    </Modal>
  );
}

export function BellScheduleSection() {
  const { managesSchool, isTeacher } = useSession();
  const { data, error, loading, reload } = useAsync(listPeriods);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok?: string; error?: string } | null>(null);

  const remove = async (p: Period) => {
    if (!window.confirm(`Delete ${p.label} (${p.start_time}–${p.end_time}) from the school day?`)) return;
    setBusy(p.id); setNote(null);
    try {
      await deletePeriod(p.id);
      setNote({ ok: `${p.label} deleted.` });
      reload();
    } catch (err) {
      setNote({ error: err instanceof ApiError ? err.message : 'Could not delete the period. Please try again.' });
    } finally {
      setBusy(null);
    }
  };
  const saved = () => { setEditing(null); setNote({ ok: 'Bell schedule updated.' }); reload(); };
  const lessons = data?.filter((p) => p.kind === 'LESSON').length ?? 0;

  return (
    <SettingsSection
      id="bell-schedule" icon="schedule" title="Bell schedule"
      description="The periods of the school day. Every class timetable uses these rows."
      aside={managesSchool && <Button variant="surface" onClick={() => { setNote(null); setEditing({ period: null }); }}><Icon name="add" size={18} />Add period</Button>}
    >
      {!managesSchool && <ReadOnlyNote>{isTeacher ? 'Only a school admin can change the school day.' : 'JHS and SHS share the school day, so only an admin who manages both divisions can change it.'}</ReadOnlyNote>}
      {loading && !data && <TableSkeleton label="Loading periods…" rows={6} avatar={false} />}
      {error && <ErrorState title="Unable to load the bell schedule" message={`${error.message} Please try again.`} onRetry={reload} />}
      {data && (
        <>
          <p className="-mt-2 text-xs text-charcoal-muted">
            {data.length} periods, {lessons} of them lessons{data.length > 0 && `, from ${data[0].start_time} to ${data[data.length - 1].end_time}`}.
          </p>
          <div className={`overflow-x-auto rounded-xl border border-warm-200 ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full text-sm">
              <thead className="bg-warm-100 text-left text-[11px] tracking-wider text-charcoal-lighter uppercase">
                <tr>
                  <th className="px-4 py-2 font-bold">Time</th><th className="px-4 py-2 font-bold">Name</th><th className="px-4 py-2 font-bold">Type</th>
                  <th className="px-4 py-2 font-bold">Length</th>{managesSchool && <th className="px-4 py-2 text-right font-bold">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id} className="border-t border-warm-200">
                    <td className="px-4 py-2 font-mono text-xs whitespace-nowrap">{p.start_time} – {p.end_time}</td>
                    <td className="px-4 py-2 font-semibold">{p.label}</td>
                    <td className="px-4 py-2"><Badge tone={KIND[p.kind].tone}>{KIND[p.kind].label}</Badge></td>
                    <td className="px-4 py-2 text-charcoal-muted">{minutes(p)} min</td>
                    {managesSchool && <td className="px-4 py-2">
                      <div className="flex justify-end gap-1">
                        <Button variant="icon" className="shadow-none" aria-label={`Edit ${p.label}`} onClick={() => { setNote(null); setEditing({ period: p }); }}><Icon name="edit" size={18} /></Button>
                        <Button variant="icon" className="shadow-none" aria-label={`Delete ${p.label}`} disabled={busy === p.id} onClick={() => remove(p)}><Icon name="delete" size={18} /></Button>
                      </div>
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {note && <SaveNote ok={note.ok} error={note.error} />}
      {editing && <PeriodForm editing={editing} onClose={() => setEditing(null)} onSaved={saved} />}
    </SettingsSection>
  );
}
