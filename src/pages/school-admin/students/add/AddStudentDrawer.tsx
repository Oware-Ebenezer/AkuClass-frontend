import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../../../components/ui/Button';
import { Icon } from '../../../../components/ui/Icon';
import { useAsync } from '../../../../hooks/useAsync';
import { listAcademicYears } from '../../../../services/academicYearService';
import { ApiError } from '../../../../services/apiClient';
import { getClassOptions } from '../../../../services/classService';
import { uploadFile } from '../../../../services/fileService';
import { createStudent } from '../../../../services/studentService';
import type { SchoolSection, StudentCreateResult } from '../../../../types/student';
import { controlClass, described } from './fieldProps';
import { Field, FormSection, PhoneInput, TextArea, TextInput } from './fields';
import { PhotoPicker } from './PhotoPicker';
import { RegisteredPanel } from './RegisteredPanel';
import {
  FIELD_ORDER, emptyStudentForm, fromServerDetails, toPayload, validateStudentForm,
  type StudentFormErrors, type StudentFormValues,
} from './studentForm';

const without = (e: StudentFormErrors, key: keyof StudentFormErrors) => { const next = { ...e }; delete next[key]; return next; };

interface Props { onClose: () => void; onRegistered: () => void; }

/**
 * Registers a student (docs/api-contract.md §10.2.1). Mount it only while open: each opening starts blank.
 * A modal <dialog> keeps focus inside; Escape asks before discarding typed details or an unsaved password.
 */
export function AddStudentDrawer({ onClose, onRegistered }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const [form, setForm] = useState<StudentFormValues>(emptyStudentForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<StudentFormErrors>({});
  const [general, setGeneral] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<StudentCreateResult | null>(null);
  const [kept, setKept] = useState(false); // the password was copied or printed

  const years = useAsync(listAcademicYears);
  const year = (years.data ?? []).find((y) => (form.academic_year_id ? y.id === form.academic_year_id : y.status === 'ACTIVE'));
  const classes = useAsync(useCallback(() => (year ? getClassOptions(year.id) : Promise.resolve([])), [year]));
  const classOptions = (classes.data ?? []).filter((c) => c.school_section === form.division);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { if (result) document.getElementById('registered-heading')?.focus(); }, [result]);

  const dirty = photo !== null || JSON.stringify(form) !== JSON.stringify(emptyStudentForm);
  const mayClose = () => {
    if (saving) return false;
    if (result) return kept || window.confirm('The temporary password will not be shown again. Close without copying or printing it?');
    return !dirty || window.confirm('Discard the details you have entered?');
  };
  const close = () => { if (mayClose()) onClose(); };

  const set = <K extends keyof StudentFormValues>(key: K, value: StudentFormValues[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => without(e, key));
  };

  const focusFirst = (e: StudentFormErrors) => {
    const first = FIELD_ORDER.find((k) => e[k]);
    if (first) requestAnimationFrame(() => document.getElementById(first === 'gender' ? 'gender-FEMALE' : first)?.focus());
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const found = validateStudentForm(form, year);
    if (errors.photo) found.photo = errors.photo;
    setErrors(found); setGeneral([]);
    if (Object.keys(found).length) return focusFirst(found);
    setSaving(true);
    try {
      const photoId = photo ? (await uploadFile(photo, 'PROFILE_PHOTO')).id : null;
      setResult(await createStudent(toPayload(form, year!.id, photoId)));
      onRegistered();
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        const mapped = fromServerDetails(err.details);
        setErrors(mapped.errors); setGeneral(mapped.general);
        focusFirst(mapped.errors);
      } else {
        setGeneral([err instanceof ApiError ? err.message : 'Unable to register this student. Please try again.']);
      }
    } finally {
      setSaving(false);
    }
  };

  const addAnother = () => { setForm(emptyStudentForm); setPhoto(null); setErrors({}); setGeneral([]); setResult(null); setKept(false); };
  const err = (k: keyof StudentFormErrors) => errors[k];
  const text = (k: keyof StudentFormValues, extra: { placeholder?: string; type?: string; autoComplete?: string; max?: string; hint?: boolean; required?: boolean } = {}) =>
    <TextInput id={k} value={String(form[k])} onValue={(v) => set(k, v as never)} error={err(k)} disabled={saving} {...extra} />;
  const segment = 'rounded-md px-4 py-1.5 text-sm font-semibold transition-colors';

  return (
    <dialog ref={dialog} aria-labelledby="add-student-title"
      onCancel={(e) => { e.preventDefault(); close(); }}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-full bg-surface p-0 text-charcoal shadow-2xl backdrop:bg-black/50 md:w-[640px]">
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-warm-200 px-6 py-4">
          <h2 id="add-student-title" className="text-xl font-bold">{result ? 'Student Registered' : 'Add Student'}</h2>
          <Button variant="icon" aria-label="Close" className="shadow-none" onClick={close} disabled={saving}><Icon name="close" /></Button>
        </header>

        {result ? (
          <>
            <RegisteredPanel result={result} onKept={() => setKept(true)} />
            <footer className="flex shrink-0 justify-end gap-3 border-t border-warm-200 px-6 py-4">
              <Button onClick={() => { if (kept || window.confirm('The temporary password will not be shown again. Continue without copying or printing it?')) addAnother(); }}>Add Another Student</Button>
              <Button variant="primary" onClick={() => { if (mayClose()) navigate(`/app/students/${result.student.id}`); }}>View Profile</Button>
            </footer>
          </>
        ) : (
          <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col" aria-busy={saving}>
            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
              <p className="text-xs text-charcoal-muted">Fields marked <span className="text-danger">*</span> are required.</p>

              <FormSection title="1. Student Information">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field id="first_name" label="First Name" required error={err('first_name')}>{text('first_name', { placeholder: 'e.g. Ama', autoComplete: 'off', required: true })}</Field>
                  <Field id="other_names" label="Other Names" error={err('other_names')}>{text('other_names', { placeholder: 'e.g. Serwaa', autoComplete: 'off' })}</Field>
                  <Field id="last_name" label="Last Name" required error={err('last_name')}>{text('last_name', { placeholder: 'e.g. Mensah', autoComplete: 'off', required: true })}</Field>
                  <Field id="date_of_birth" label="Date of Birth" required error={err('date_of_birth')}>{text('date_of_birth', { type: 'date', required: true, max: new Date().toISOString().slice(0, 10) })}</Field>
                  <fieldset aria-invalid={err('gender') ? true : undefined} aria-describedby={err('gender') ? 'gender-error' : undefined}>
                    <legend className="mb-1 text-xs font-semibold">Gender <span className="text-danger" aria-hidden="true">*</span></legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(['FEMALE', 'MALE'] as const).map((g) => (
                        <label key={g} className={`flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm font-semibold has-[:checked]:border-teal has-[:checked]:bg-teal-pale has-[:checked]:text-teal-dark has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal ${err('gender') ? 'border-danger' : 'border-warm-200 bg-warm-100'}`}>
                          <input type="radio" id={`gender-${g}`} name="gender" value={g} checked={form.gender === g} disabled={saving} required onChange={() => set('gender', g)} className="accent-teal" />
                          {g === 'FEMALE' ? 'Female' : 'Male'}
                        </label>
                      ))}
                    </div>
                    {err('gender') && <p id="gender-error" className="mt-1 text-xs text-danger">{err('gender')}</p>}
                  </fieldset>
                  <Field id="admission_number" label="Admission Number" required error={err('admission_number')}>{text('admission_number', { placeholder: 'e.g. AKC-2026-00421', autoComplete: 'off', required: true })}</Field>
                  <Field id="admission_date" label="Admission Date" required error={err('admission_date')}>{text('admission_date', { type: 'date', required: true })}</Field>
                </div>
                <PhotoPicker file={photo} error={err('photo')} disabled={saving}
                  onChange={(f, e) => { setPhoto(f); setErrors((prev) => (e ? { ...prev, photo: e } : without(prev, 'photo'))); }} />
              </FormSection>

              <FormSection title="2. Contact Information">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field id="email" label="Email Address" className="sm:col-span-2" error={err('email')} hint="Not required. Students without email sign in with a username.">
                    {text('email', { type: 'email', placeholder: 'student@example.com', autoComplete: 'off', hint: true })}
                  </Field>
                  <Field id="phone" label="Phone Number" error={err('phone')}>
                    <PhoneInput id="phone" value={form.phone} onValue={(v) => set('phone', v)} error={err('phone')} disabled={saving} placeholder="24 123 4567" />
                  </Field>
                  <Field id="address" label="Residential Address" className="sm:col-span-2" error={err('address')}>
                    <TextArea id="address" value={form.address} onValue={(v) => set('address', v)} error={err('address')} disabled={saving} placeholder="House No. 14, East Legon, Accra" />
                  </Field>
                </div>
              </FormSection>

              <FormSection title="3. Guardian / Parent">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field id="guardian_name" label="Guardian Name" required error={err('guardian_name')}>{text('guardian_name', { placeholder: 'e.g. Abena Mensah', autoComplete: 'off', required: true })}</Field>
                  <Field id="guardian_relationship" label="Relationship" error={err('guardian_relationship')}>{text('guardian_relationship', { placeholder: 'e.g. Mother, Father, Aunt', autoComplete: 'off' })}</Field>
                  <Field id="guardian_phone" label="Guardian Phone" required error={err('guardian_phone')}>
                    <PhoneInput id="guardian_phone" value={form.guardian_phone} onValue={(v) => set('guardian_phone', v)} error={err('guardian_phone')} disabled={saving} required placeholder="20 987 6543" />
                  </Field>
                  <Field id="guardian_email" label="Guardian Email" error={err('guardian_email')}>{text('guardian_email', { type: 'email', placeholder: 'guardian@example.com', autoComplete: 'off' })}</Field>
                  <Field id="guardian_address" label="Guardian Address" className="sm:col-span-2" error={err('guardian_address')}
                    aside={<label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-charcoal-muted">
                      <input type="checkbox" checked={form.guardian_same_address} disabled={saving} onChange={(e) => set('guardian_same_address', e.target.checked)} className="accent-teal" />
                      Same as student's address
                    </label>}>
                    <TextArea id="guardian_address" value={form.guardian_same_address ? form.address : form.guardian_address} onValue={(v) => set('guardian_address', v)}
                      error={err('guardian_address')} disabled={saving || form.guardian_same_address} placeholder="Enter guardian residential address" />
                  </Field>
                </div>
              </FormSection>

              <FormSection title="4. Academic Placement">
                <div role="group" aria-labelledby="division-label">
                  <span id="division-label" className="mb-1 block text-xs font-semibold">School Division</span>
                  <div className="inline-flex rounded-lg bg-warm-200/70 p-1">
                    {(['JHS', 'SHS'] as SchoolSection[]).map((d) => (
                      <button key={d} type="button" aria-pressed={form.division === d} disabled={saving}
                        onClick={() => { set('division', d); set('class_id', ''); }}
                        className={`${segment} ${form.division === d ? 'bg-surface text-teal shadow-sm' : 'text-charcoal-muted hover:text-charcoal'}`}>{d}</button>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-charcoal-muted">Filters the class list.</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field id="class_id" label="Class" required error={err('class_id')}>
                    <select {...described('class_id', err('class_id'), false, true)} value={form.class_id} disabled={saving || classes.loading}
                      onChange={(e) => set('class_id', e.target.value)} className={`h-10 pr-8 pl-3 ${controlClass(err('class_id'))}`}>
                      <option value="">{classes.loading ? 'Loading classes…' : `Select a ${form.division} class`}</option>
                      {classOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </Field>
                  <Field id="academic_year_id" label="Academic Year" required error={err('academic_year_id') ?? (years.error ? 'Unable to load academic years.' : undefined)}>
                    <select {...described('academic_year_id', err('academic_year_id'), false, true)} value={year?.id ?? ''} disabled={saving || years.loading}
                      onChange={(e) => { set('academic_year_id', e.target.value); set('class_id', ''); }} className={`h-10 pr-8 pl-3 ${controlClass(err('academic_year_id'))}`}>
                      {!year && <option value="">{years.loading ? 'Loading…' : 'Select a year'}</option>}
                      {(years.data ?? []).map((y) => <option key={y.id} value={y.id}>{y.name}{y.status === 'ACTIVE' ? ' (current)' : ''}</option>)}
                    </select>
                  </Field>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-charcoal-muted">
                  <Icon name="info" size={16} className="text-teal" />The admission date must fall within the chosen academic year.
                </p>
              </FormSection>

              <FormSection title="5. Sign-in Account">
                <div className="flex items-start gap-3 rounded-xl border border-teal-pale bg-teal-pale/60 p-4 text-sm">
                  <Icon name="key" size={20} className="mt-0.5 shrink-0 text-teal" />
                  <p>A username and a temporary password are created when you save. The student must change the password at first sign-in.</p>
                </div>
              </FormSection>

              {general.length > 0 && (
                <div role="alert" className="rounded-lg border border-danger/40 bg-danger/5 p-3 text-sm text-danger">
                  {general.map((m) => <p key={m}>{m}</p>)}
                </div>
              )}
            </div>

            <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-warm-200 px-6 py-4">
              {Object.keys(errors).length > 0 && <p className="mr-auto text-xs text-danger">Check the highlighted fields.</p>}
              <Button onClick={close} disabled={saving}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
                {saving ? 'Saving…' : 'Save Student'}
              </Button>
            </footer>
          </form>
        )}
      </div>
    </dialog>
  );
}
