import { useState, type FormEvent } from 'react';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { useSave } from '../../../hooks/useSave';
import { createTeacher, updateTeacher } from '../../../services/teacherService';
import type { Teacher, TeacherCreateResult, TeacherPayload } from '../../../types/teacher';
import { changedFields } from '../../../utils/changes';
import { EMAIL, ghanaPhone, localPhone } from '../students/add/studentForm';
import { Field, PhoneInput, TextInput } from '../students/add/fields';

type Values = Record<'first_name' | 'other_names' | 'last_name' | 'staff_number' | 'email' | 'phone', string>;
const LABEL: Record<keyof Values, string> = { first_name: 'First Name', other_names: 'Other Names', last_name: 'Last Name', staff_number: 'Staff Number', email: 'Email Address', phone: 'Phone Number' };

const toPayload = (v: Values): TeacherPayload => ({
  first_name: v.first_name.trim(), other_names: v.other_names.trim() || null, last_name: v.last_name.trim(),
  staff_number: v.staff_number.trim(), email: v.email.trim().toLowerCase(), phone: ghanaPhone(v.phone) ?? '',
});

function validate(v: Values) {
  const e: Record<string, string> = {};
  for (const k of ['first_name', 'last_name', 'staff_number', 'email', 'phone'] as const) if (!v[k].trim()) e[k] = `Enter the ${LABEL[k].toLowerCase()}.`;
  if (!e.email && !EMAIL.test(v.email.trim())) e.email = 'Enter a valid email address.';
  if (!e.phone && !ghanaPhone(v.phone)) e.phone = 'Enter a 9-digit number after +233.';
  return e;
}

interface Props { teacher?: Omit<Teacher, 'classes'>; onClose: () => void; onSaved: (created?: TeacherCreateResult) => void; }

/** Adds a teacher, or changes one's details. Classes and subjects are set on the class. Mount only while open. */
export function TeacherFormModal({ teacher: t, onClose, onSaved }: Props) {
  const [first] = useState<Values>({
    first_name: t?.first_name ?? '', other_names: t?.other_names ?? '', last_name: t?.last_name ?? '',
    staff_number: t?.staff_number ?? '', email: t?.email ?? '', phone: localPhone(t?.phone ?? null),
  });
  const [form, setForm] = useState(first);
  const { saving, error, fields, save, setError, setFields } = useSave(Object.keys(LABEL));
  const canClose = () => !saving && (JSON.stringify(form) === JSON.stringify(first) || window.confirm('Discard the details you have entered?'));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const found = validate(form);
    setFields(found); setError(null);
    const bad = Object.keys(found)[0];
    if (bad) return document.getElementById(bad)?.focus();
    void save(async () => {
      if (!t) return onSaved(await createTeacher(toPayload(form)));
      const changes = changedFields(toPayload(first), toPayload(form));
      if (Object.keys(changes).length) await updateTeacher(t.id, changes);
      onSaved();
    });
  };
  const text = (id: keyof Values, extra: { type?: string; placeholder?: string; optional?: boolean; className?: string; hint?: string } = {}) => {
    const { optional, className, hint, ...rest } = extra;
    return (
      <Field id={id} label={LABEL[id]} required={!optional} error={fields[id]} className={className} hint={hint}>
        <TextInput id={id} value={form[id]} onValue={(v) => setForm((f) => ({ ...f, [id]: v }))} error={fields[id]} hint={!!hint} required={!optional} disabled={saving} autoComplete="off" {...rest} />
      </Field>
    );
  };

  return (
    <Modal open onClose={onClose} canClose={canClose} title={t ? `Edit ${t.display_name}` : 'Add Teacher'}
      footer={<><Button onClick={() => { if (canClose()) onClose(); }} disabled={saving}>Cancel</Button><Button type="submit" form="teacher-form" variant="primary" disabled={saving}>{saving ? 'Saving…' : t ? 'Save Changes' : 'Save Teacher'}</Button></>}>
      <form id="teacher-form" noValidate onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {text('first_name', { placeholder: 'e.g. Adwoa' })}
          {text('last_name', { placeholder: 'e.g. Boateng' })}
          {text('other_names', { optional: true })}
          {text('staff_number', { placeholder: 'e.g. AKC-T-0149' })}
          {text('email', { type: 'email', placeholder: 'teacher@example.com', className: 'sm:col-span-2', hint: 'The teacher signs in with this address.' })}
          <Field id="phone" label={LABEL.phone} required error={fields.phone} className="sm:col-span-2">
            <PhoneInput id="phone" value={form.phone} onValue={(v) => setForm((f) => ({ ...f, phone: v }))} error={fields.phone} disabled={saving} required placeholder="24 123 4567" />
          </Field>
        </div>
        {!t && <p className="text-xs text-charcoal-muted">A temporary password is created when you save. Give the teacher classes and subjects from each class's page.</p>}
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
