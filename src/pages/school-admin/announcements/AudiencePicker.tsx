import { Icon } from '../../../components/ui/Icon';
import { Select } from '../../../components/ui/Select';
import { AUDIENCE_LABEL, audienceText } from '../../../constants/announcement';
import type { Audience, AudienceType } from '../../../types/announcement';
import type { ClassListItem } from '../../../types/class';

interface Props { offered: AudienceType[]; classes: ClassListItem[]; value: Audience[]; disabled: boolean; onChange: (value: Audience[]) => void; }

/** One announcement can address several groups and classes (contract §10.10). The whole school already includes the rest. */
export function AudiencePicker({ offered, classes, value, disabled, onChange }: Props) {
  const has = (t: AudienceType) => value.some((a) => a.audience_type === t);
  const whole = has('SCHOOL');
  const toggle = (t: AudienceType) => {
    if (has(t)) onChange(value.filter((a) => a.audience_type !== t));
    else {
      const added = { audience_type: t, target_id: null };
      const inDivision = new Set(classes.filter((c) => c.division === t).map((c) => c.id));
      onChange(t === 'SCHOOL' ? [added] : [...value.filter((a) => !inDivision.has(a.target_id ?? '')), added]);
    }
  };
  const chosen = value.filter((a) => a.audience_type === 'CLASS' || a.audience_type === 'USER');
  const classNames = new Map(classes.map((c) => [c.id, c.name]));
  // Classes of a division that is already addressed would only repeat it.
  const left = classes.filter((c) => !has(c.division) && !chosen.some((a) => a.target_id === c.id));

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="mb-1 text-xs font-semibold text-charcoal-lighter">Audience</legend>
      <div className="flex flex-wrap gap-2">
        {offered.filter((t) => t !== 'CLASS').map((t) => (
          <label key={t} className="flex cursor-pointer items-center gap-2 rounded-lg border border-warm-200 px-3 py-2 text-sm has-[:checked]:border-teal has-[:checked]:bg-teal-pale has-[:disabled]:cursor-default has-[:disabled]:opacity-50">
            <input type="checkbox" className="accent-teal" checked={has(t)} disabled={whole && t !== 'SCHOOL'} onChange={() => toggle(t)} />{AUDIENCE_LABEL[t]}
          </label>
        ))}
      </div>
      {!whole && (
        <Select aria-label="Add a class" value="" disabled={left.length === 0}
          options={[{ value: '', label: left.length ? 'Add a class…' : 'No more classes to add' }, ...left.map((c) => ({ value: c.id, label: c.name }))]}
          onChange={(e) => { if (e.target.value) onChange([...value, { audience_type: 'CLASS', target_id: e.target.value }]); }} />
      )}
      {chosen.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chosen.map((a) => (
            <li key={`${a.audience_type}:${a.target_id}`} className="flex items-center gap-1 rounded-full bg-warm-100 py-1 pr-1 pl-3 text-xs font-semibold">
              {audienceText(a, classNames)}
              <button type="button" aria-label={`Remove ${audienceText(a, classNames)}`} onClick={() => onChange(value.filter((x) => x !== a))} className="flex rounded-full p-0.5 text-charcoal-muted hover:bg-warm-200 hover:text-charcoal"><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
