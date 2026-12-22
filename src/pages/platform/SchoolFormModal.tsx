import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { SCHOOL_TYPES } from '../../constants/platform';
import { useSave } from '../../hooks/useSave';
import { createSchool, updateSchool } from '../../services/platformService';
import type { SchoolType } from '../../types/auth';
import type { SchoolDetail, SchoolPayload } from '../../types/platform';
import { changedFields } from '../../utils/changes';
import { Field, PhoneInput, TextInput } from '../school-admin/students/add/fields';
import { EMAIL, ghanaPhone, localPhone } from '../school-admin/students/add/studentForm';

interface Values { name: string; code: string; school_type: SchoolType; address: string; phone: string; email: string; }
const toPayload = (v: Values): SchoolPayload => ({
  name: v.name.trim(), code: v.code.trim().toUpperCase(), school_type: v.school_type, address: v.address.trim() || null,
  phone: v.phone.trim() ? ghanaPhone(v.phone) : null, email: v.email.trim().toLowerCase() || null,
});

function validate(v: Values) {
  const e: Record<string, string> = {};
  if (!v.name.trim()) e.name = 'Enter the name of the school.';
  if (!/^[a-z0-9]{3,10}$/i.test(v.code.trim())) e.code = 'Use 3 to 10 letters and digits, without spaces.';
  if (v.phone.trim() && !ghanaPhone(v.phone)) e.phone = 'Enter a 9-digit number after +233, or leave it blank.';
  if (v.email.trim() && !EMAIL.test(v.email.trim())) e.email = 'Enter a valid email address, or leave it blank.';
  return e;
}

/** Adds a school, or changes its details. `onSaved` gets the id. Mount only while open. */
export function SchoolFormModal({ school: s, onClose, onSaved }: { school?: SchoolDetail; onClose: () => void; onSaved: (id: string) => void }) {
  const [first] = useState<Values>({ name: s?.name ?? '', code: s?.code ?? '', school_type: s?.school_type ?? 'JHS_SHS', address: s?.address ?? '', phone: localPhone(s?.phone ?? null), email: s?.email ?? '' });
  const [form, setForm] = useState(first);
  const { saving, error, fields, save, setError, setFields } = useSave(Object.keys(first));
  const canClose = () => !saving && (JSON.stringify(form) === JSON.stringify(first) || window.confirm('Discard the details you have entered?'));
  const set = (patch: Partial<Values>) => setForm((f) => ({ ...f, ...patch }));
  const codeFixed = !!s && s.counts.students > 0;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const found = validate(form);
    setFields(found); setError(null);
    const bad = Object.keys(found)[0];
    if (bad) return document.getElementById(bad)?.focus();
    void save(async () => {
      if (!s) return onSaved((await createSchool(toPayload(form))).id);
      const changes = changedFields(toPayload(first), toPayload(form));
      if (Object.keys(changes).length) await updateSchool(s.id, changes);
      onSaved(s.id);
    });
  };

  return (
    <Modal open onClose={onClose} canClose={canClose} title={s ? `Edit ${s.name}` : 'Add School'}
      footer={<><Button onClick={() => { if (canClose()) onClose(); }} disabled={saving}>Cancel</Button><Button type="submit" form="school-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : s ? 'Save Changes' : 'Save School'}</Button></>}>
      <form id="school-form" noValidate onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="name" label="School Name" required error={fields.name} className="sm:col-span-2">
          <TextInput id="name" value={form.name} onValue={(name) => set({ name })} error={fields.name} required disabled={saving} autoComplete="off" />
        </Field>
        <Field id="code" label="School Code" required error={fields.code} hint={codeFixed ? 'Fixed, because student usernames are built from it.' : 'Student usernames start with it. It cannot change once the school has students.'}>
          <TextInput id="code" value={form.code} onValue={(code) => set({ code })} error={fields.code} hint required disabled={saving || codeFixed} maxLength={10} autoComplete="off" placeholder="e.g. AKC0482" />
        </Field>
        <Select id="school_type" label="Divisions *" options={SCHOOL_TYPES} error={fields.school_type} disabled={saving} value={form.school_type} onChange={(e) => set({ school_type: e.target.value as SchoolType })} />
        {s && s.school_type !== 'JHS_SHS' && form.school_type === 'JHS_SHS' && <p className="rounded-lg bg-orange-pale p-3 text-xs sm:col-span-2">Its admins keep managing only {s.school_type}. After saving, give one admin both divisions.</p>}
        <Field id="address" label="Address" error={fields.address} className="sm:col-span-2">
          <TextInput id="address" value={form.address} onValue={(address) => set({ address })} error={fields.address} disabled={saving} autoComplete="off" />
        </Field>
        <Field id="phone" label="Phone Number" error={fields.phone}><PhoneInput id="phone" value={form.phone} onValue={(phone) => set({ phone })} error={fields.phone} disabled={saving} placeholder="32 200 0000" /></Field>
        <Field id="email" label="Email Address" error={fields.email}><TextInput id="email" type="email" value={form.email} onValue={(email) => set({ email })} error={fields.email} disabled={saving} autoComplete="off" /></Field>
        {error && <p role="alert" className="text-xs text-danger sm:col-span-2">{error}</p>}
      </form>
    </Modal>
  );
}
