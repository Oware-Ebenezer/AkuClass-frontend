import { useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { useSession } from '../../../context/session';
import { ReadOnlyNote } from '../../../components/ui/ReadOnlyNote';
import { ErrorState } from '../../../components/ui/ErrorState';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { TextSkeleton } from '../../../components/ui/Skeleton';
import { useAsync } from '../../../hooks/useAsync';
import { ApiError } from '../../../services/apiClient';
import { getGradingSettings, saveGradingSettings } from '../../../services/settingsService';
import type { GradingSettings } from '../../../types/settings';
import { SaveNote, SettingsSection } from './SettingsSection';

// Inputs hold text while editing; numbers are parsed on save so a half-typed value is not lost.
interface Band { key: number; min_total: string; grade: string; label: string; }
interface Draft { class_score_max: string; exam_score_max: string; class_score_weight: string; exam_score_weight: string; bands: Band[]; }

let bandKey = 0;
// A new school has none, and no scale is suggested (contract §9.27).
const toDraft = (g: GradingSettings | null): Draft => !g ? { class_score_max: '', exam_score_max: '', class_score_weight: '', exam_score_weight: '', bands: [{ key: ++bandKey, min_total: '0', grade: '', label: '' }] } : ({
  class_score_max: String(g.class_score_max), exam_score_max: String(g.exam_score_max),
  class_score_weight: String(g.class_score_weight), exam_score_weight: String(g.exam_score_weight),
  bands: g.grade_bands.map((b) => ({ key: ++bandKey, min_total: String(b.min_total), grade: b.grade, label: b.label })),
});
const num = (s: string) => (s.trim() === '' ? NaN : Number(s));

function GradingForm({ initial, onSaved }: { initial: GradingSettings | null; onSaved: (g: GradingSettings) => void }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (patch: Partial<Draft>) => { setDraft((d) => ({ ...d, ...patch })); setOk(null); };
  const setBand = (key: number, patch: Partial<Band>) => set({ bands: draft.bands.map((b) => (b.key === key ? { ...b, ...patch } : b)) });
  const weightSum = num(draft.class_score_weight) + num(draft.exam_score_weight);
  const weightError = Number.isFinite(weightSum) && weightSum !== 100 ? `The weights add up to ${weightSum}%; they must make 100%.` : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true); setOk(null); setError(null);
    try {
      const saved = await saveGradingSettings({
        class_score_max: num(draft.class_score_max), exam_score_max: num(draft.exam_score_max),
        class_score_weight: num(draft.class_score_weight), exam_score_weight: num(draft.exam_score_weight),
        grade_bands: draft.bands.map((b) => ({ min_total: num(b.min_total), grade: b.grade, label: b.label })),
      });
      setDraft(toDraft(saved));
      setOk('Grading settings saved. Totals and grades on the Results screen now use them.');
      onSaved(saved);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the grading settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      {!initial && <p className="rounded-lg bg-orange-pale p-3 text-sm">Your school has no grading settings yet. Results can be entered once you save them.</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <fieldset className="flex flex-col gap-3 rounded-xl bg-warm-100 p-4">
          <legend className="sr-only">Class score</legend>
          <span className="font-semibold">Class score</span>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Marked out of" name="class_score_max" type="number" min={1} step={1} required value={draft.class_score_max} onChange={(e) => set({ class_score_max: e.target.value })} />
            <Input label="Weight (%)" name="class_score_weight" type="number" min={0} max={100} step={1} required value={draft.class_score_weight} onChange={(e) => set({ class_score_weight: e.target.value })} />
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-3 rounded-xl bg-warm-100 p-4">
          <legend className="sr-only">Exam score</legend>
          <span className="font-semibold">Exam score</span>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Marked out of" name="exam_score_max" type="number" min={1} step={1} required value={draft.exam_score_max} onChange={(e) => set({ exam_score_max: e.target.value })} />
            <Input label="Weight (%)" name="exam_score_weight" type="number" min={0} max={100} step={1} required value={draft.exam_score_weight} onChange={(e) => set({ exam_score_weight: e.target.value })} />
          </div>
        </fieldset>
      </div>
      {weightError ? <p className="-mt-2 text-xs text-danger">{weightError}</p> : (
        <p className="-mt-2 text-xs text-charcoal-muted">
          A student’s total is out of 100: the class score counts for {draft.class_score_weight || '…'}% and the exam for {draft.exam_score_weight || '…'}%.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold">Grade bands</span>
          <Button variant="surface" onClick={() => set({ bands: [...draft.bands, { key: ++bandKey, min_total: '', grade: '', label: '' }] })}><Icon name="add" size={18} />Add band</Button>
        </div>
        <p className="text-xs text-charcoal-muted">A total gets the grade of the highest band it reaches. The lowest band must start at 0.</p>
        <div className="overflow-x-auto rounded-xl border border-warm-200">
          <table className="w-full text-sm">
            <thead className="bg-warm-100 text-left text-[11px] tracking-wider text-charcoal-lighter uppercase">
              <tr><th className="px-3 py-2 font-bold">From total</th><th className="px-3 py-2 font-bold">Grade</th><th className="px-3 py-2 font-bold">Description</th><th className="w-12 px-3 py-2"><span className="sr-only">Remove</span></th></tr>
            </thead>
            <tbody>
              {draft.bands.map((b, i) => (
                <tr key={b.key} className="border-t border-warm-200">
                  <td className="px-3 py-2"><Input aria-label={`Band ${i + 1} lowest total`} type="number" min={0} max={100} step="any" required className="w-24" value={b.min_total} onChange={(e) => setBand(b.key, { min_total: e.target.value })} /></td>
                  <td className="px-3 py-2"><Input aria-label={`Band ${i + 1} grade`} required maxLength={4} className="w-20" value={b.grade} onChange={(e) => setBand(b.key, { grade: e.target.value })} /></td>
                  <td className="px-3 py-2"><Input aria-label={`Band ${i + 1} description`} maxLength={40} value={b.label} onChange={(e) => setBand(b.key, { label: e.target.value })} /></td>
                  <td className="px-3 py-2">
                    <Button variant="icon" aria-label={`Remove band ${b.grade || i + 1}`} className="shadow-none" disabled={draft.bands.length === 1} onClick={() => set({ bands: draft.bands.filter((x) => x.key !== b.key) })}><Icon name="delete" size={18} /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SaveNote ok={ok} error={error} />
        <div className="ml-auto flex gap-2">
          <Button disabled={saving} onClick={() => { setDraft(toDraft(initial)); setOk(null); setError(null); }}>Discard changes</Button>
          <Button type="submit" variant="primary" disabled={saving || !!weightError}>{saving ? 'Saving…' : 'Save grading'}</Button>
        </div>
      </div>
    </form>
  );
}

// For a teacher, and an admin of one division of a combined school: they share these settings but may not change them (contract §7.5, §7.6).
function GradingView({ g }: { g: GradingSettings }) {
  const { isTeacher } = useSession();
  return (
    <>
      <ReadOnlyNote>{isTeacher ? 'Only a school admin can change these settings.' : 'JHS and SHS share these settings, so only an admin who manages both divisions can change them.'}</ReadOnlyNote>
      <p className="text-sm">
        The class score is marked out of <b>{g.class_score_max}</b> and counts for <b>{g.class_score_weight}%</b>. The exam is marked out of <b>{g.exam_score_max}</b> and counts for <b>{g.exam_score_weight}%</b>.
      </p>
      <div className="overflow-x-auto rounded-xl border border-warm-200">
        <table className="w-full text-sm">
          <thead className="bg-warm-100 text-left text-[11px] tracking-wider text-charcoal-lighter uppercase">
            <tr><th className="px-4 py-2 font-bold">From total</th><th className="px-4 py-2 font-bold">Grade</th><th className="px-4 py-2 font-bold">Description</th></tr>
          </thead>
          <tbody>
            {g.grade_bands.map((b) => <tr key={b.min_total} className="border-t border-warm-200"><td className="px-4 py-2">{b.min_total}</td><td className="px-4 py-2 font-semibold">{b.grade}</td><td className="px-4 py-2">{b.label}</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function GradingSection() {
  const { managesSchool, isTeacher } = useSession();
  const { data, error, loading, reload } = useAsync(getGradingSettings);
  const [saved, setSaved] = useState<GradingSettings | null>(null);
  const current = saved ?? data;
  return (
    <SettingsSection id="grading" icon="calculate" title="Grading" description="How class and exam scores combine into a total, and the grade each total earns. Applies to the whole school.">
      {loading && !data && <TextSkeleton label="Loading grading settings…" lines={5} />}
      {error && <ErrorState title="Unable to load grading settings" message={`${error.message} Please try again.`} onRetry={reload} />}
      {!loading && !error && managesSchool && <GradingForm initial={current} onSaved={setSaved} />}
      {!loading && !error && !managesSchool && (current ? <GradingView g={current} /> : <ReadOnlyNote>Your school has no grading settings yet. {isTeacher ? 'A school admin' : 'An admin who manages both divisions'} has to save them before results can be entered.</ReadOnlyNote>)}
    </SettingsSection>
  );
}
