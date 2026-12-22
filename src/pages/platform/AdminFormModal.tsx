import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { SCOPE_LABEL, scopesFor } from '../../constants/platform';
import { useSave } from '../../hooks/useSave';
import { createSchoolAdmin, updateSchoolAdmin } from '../../services/platformService';
import type { AdministrativeScope } from '../../types/auth';
import type { AdminCreateResult, AdminPayload, SchoolAdmin, SchoolDetail } from '../../types/platform';
import { changedFields } from '../../utils/changes';
import { Field, TextInput } from '../school-admin/students/add/fields';
import { EMAIL } from '../school-admin/students/add/studentForm';

const LABEL = { first_name: 'First Name', last_name: 'Last Name', other_names: 'Other Names', email: 'Email Address' };
type Values = Record<keyof typeof LABEL, string> & { administrative_scope: AdministrativeScope };
const toPayload = (v: Values): AdminPayload => ({
  first_name: v.first_name.trim(), other_names: v.other_names.trim() || null, last_name: v.last_name.trim(), email: v.email.trim().toLowerCase(), administrative_scope: v.administrative_scope,
});

interface Props { school: SchoolDetail; admin?: SchoolAdmin; onClose: () => void; onSaved: (created?: AdminCreateResult) => void; }

/** Adds a school admin, or changes one. Mount only while open. */
export function AdminFormModal({ school, admin: a, onClose, onSaved }: Props) {
  const scopes = scopesFor(school.school_type);
  const [first] = useState<Values>({ first_name: a?.first_name ?? '', last_name: a?.last_name ?? '', other_names: a?.other_names ?? '', email: a?.email ?? '', administrative_scope: a?.administrative_scope ?? scopes[0] });
  const [form, setForm] = useState(first);
  const { saving, error, fields, save, setError, setFields } = useSave(Object.keys(first));
  const canClose = () => !saving && (JSON.stringify(form) === JSON.stringify(first) || window.confirm('Discard the details you have entered?'));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const found: Record<string, string> = {};
    for (const k of ['first_name', 'last_name', 'email'] as const) if (!form[k].trim()) found[k] = `Enter the ${LABEL[k].toLowerCase()}.`;
    if (!found.email && !EMAIL.test(form.email.trim())) found.email = 'Enter a valid email address.';
    setFields(found); setError(null);
    const bad = Object.keys(found)[0];
    if (bad) return document.getElementById(bad)?.focus();
    void save(async () => {
      if (!a) return onSaved(await createSchoolAdmin(school.id, toPayload(form)));
      const changes = changedFields(toPayload(first), toPayload(form));
      if (Object.keys(changes).length) await updateSchoolAdmin(a.id, changes);
      onSaved();
    });
  };
  const text = (id: keyof typeof LABEL, extra: { type?: string; hint?: string; className?: string } = {}) => {
    const required = id !== 'other_names';
    return (
      <Field id={id} label={LABEL[id]} required={required} error={fields[id]} hint={extra.hint} className={extra.className}>
        <TextInput id={id} type={extra.type} value={form[id]} onValue={(v) => setForm((f) => ({ ...f, [id]: v }))} error={fields[id]} hint={!!extra.hint} required={required} disabled={saving} autoComplete="off" />
      </Field>
    );
  };

  return (
    <Modal open onClose={onClose} canClose={canClose} title={a ? `Edit ${a.display_name}` : 'Add School Admin'}
      footer={<><Button onClick={() => { if (canClose()) onClose(); }} disabled={saving}>Cancel</Button><Button type="submit" form="admin-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : a ? 'Save Changes' : 'Save Admin'}</Button></>}>
      <form id="admin-form" noValidate onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {text('first_name')}
        {text('last_name')}
        {text('other_names', { className: 'sm:col-span-2' })}
        {text('email', { type: 'email', className: 'sm:col-span-2', hint: 'They sign in with this address.' })}
        {scopes.length > 1 && (
          <div className="sm:col-span-2">
            <Select id="administrative_scope" label="Manages *" options={scopes.map((value) => ({ value, label: SCOPE_LABEL[value] }))} error={fields.administrative_scope} disabled={saving}
              value={form.administrative_scope} onChange={(e) => setForm((f) => ({ ...f, administrative_scope: e.target.value as AdministrativeScope }))} />
            <p className="mt-1 text-xs text-charcoal-muted">{a && form.administrative_scope !== first.administrative_scope ? `Saving signs ${a.display_name} out on every device.` : 'At least one admin should manage both. Only they can change what the whole school shares.'}</p>
          </div>
        )}
        {!a && <p className="text-xs text-charcoal-muted sm:col-span-2">A temporary password is created when you save. Pass it on yourself; AkuClass does not email it.</p>}
        {error && <p role="alert" className="text-xs text-danger sm:col-span-2">{error}</p>}
      </form>
    </Modal>
  );
}
