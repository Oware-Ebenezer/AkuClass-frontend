import { useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { useSave } from '../../../hooks/useSave';
import { ApiError } from '../../../services/apiClient';
import type { DatesPatch, YearPayload } from '../../../types/calendar';
import { Field, TextInput } from '../students/add/fields';

interface Props { title: string; nameLabel: string; hint: string; initial: YearPayload; onSave: (p: YearPayload & Pick<DatesPatch, 'confirm_records_outside'>) => Promise<void>; onClose: () => void; }

/** The name and dates of a year or a term. Mount only while open. */
export function DatesFormModal({ title, nameLabel, hint, initial, onSave, onClose }: Props) {
  const [form, setForm] = useState(initial);
  // The backend noticed registers or enrollments outside the new dates; saving again accepts that (contract §9.5).
  const [outside, setOutside] = useState<string | null>(null);
  const { saving, error, fields, save, setError, setFields } = useSave(['name', 'start_date', 'end_date']);
  const canClose = () => !saving && (JSON.stringify(form) === JSON.stringify(initial) || window.confirm('Discard the details you have entered?'));
  const set = (patch: Partial<YearPayload>) => { setForm((f) => ({ ...f, ...patch })); setOutside(null); };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const found: Record<string, string> = {};
    if (!form.name.trim()) found.name = 'Enter a name.';
    if (!form.start_date) found.start_date = 'Enter the first day.';
    if (!form.end_date) found.end_date = 'Enter the last day.';
    else if (form.start_date && form.end_date <= form.start_date) found.end_date = 'The last day must be after the first day.';
    setFields(found); setError(null);
    const bad = Object.keys(found)[0];
    if (bad) return document.getElementById(bad)?.focus();
    void save(async () => {
      try {
        await onSave({ ...form, name: form.name.trim(), ...(outside && { confirm_records_outside: true }) });
      } catch (e) {
        if (!(e instanceof ApiError) || e.code !== 'RECORDS_OUTSIDE_DATES') throw e;
        setOutside(e.message);
      }
    });
  };
  const date = (id: 'start_date' | 'end_date', label: string) => (
    <Field id={id} label={label} required error={fields[id]}><TextInput id={id} type="date" value={form[id]} onValue={(v) => set({ [id]: v })} error={fields[id]} required disabled={saving} /></Field>
  );
  return (
    <Modal open onClose={onClose} canClose={canClose} title={title}
      footer={<><Button onClick={() => { if (canClose()) onClose(); }} disabled={saving}>Cancel</Button><Button type="submit" form="dates-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : outside ? 'Save Anyway' : 'Save'}</Button></>}>
      <form id="dates-form" noValidate onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="name" label={nameLabel} required error={fields.name} className="sm:col-span-2">
          <TextInput id="name" value={form.name} onValue={(name) => set({ name })} error={fields.name} required disabled={saving} maxLength={40} autoComplete="off" />
        </Field>
        {date('start_date', 'First Day')}
        {date('end_date', 'Last Day')}
        <p className="text-xs text-charcoal-muted sm:col-span-2">{hint}</p>
        {outside && <p role="alert" className="rounded-lg bg-orange-pale p-3 text-xs sm:col-span-2">{outside}</p>}
        {error && <p role="alert" className="text-xs text-danger sm:col-span-2">{error}</p>}
      </form>
    </Modal>
  );
}
