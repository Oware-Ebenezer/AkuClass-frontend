import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Drawer } from '../../../../components/ui/Drawer';
import { Button } from '../../../../components/ui/Button';
import { Icon } from '../../../../components/ui/Icon';
import { useSession } from '../../../../context/session';
import { useAsync } from '../../../../hooks/useAsync';
import { usePhotoUpload } from '../../../../hooks/usePhotoUpload';
import { listAcademicYears } from '../../../../services/academicYearService';
import { ApiError } from '../../../../services/apiClient';
import { getClassOptions } from '../../../../services/classService';
import { createStudent } from '../../../../services/studentService';
import type { Division } from '../../../../types';
import type { StudentCreateResult } from '../../../../types/student';
import { controlClass, described } from './fieldProps';
import { Field, FormSection } from './fields';
import { RegisteredPanel } from './RegisteredPanel';
import { StudentFields } from './StudentFields';
import {
  emptyStudentForm, focusFirstError, fromServerDetails, toPayload, validateStudentForm, without,
  type StudentFormErrors, type StudentFormValues,
} from './studentForm';

interface Props { /** Starts in this class. */ classId?: string; division?: Division; onClose: () => void; onRegistered: () => void; }

/**
 * Registers a student (docs/api-contract.md §10.2.1). Mount it only while open: each opening starts blank.
 * Escape asks before discarding typed details or an unsaved password.
 */
export function AddStudentDrawer({ classId = '', division, onClose, onRegistered }: Props) {
  const navigate = useNavigate();
  const { divisions } = useSession();
  const [blank] = useState<StudentFormValues>({ ...emptyStudentForm, division: division ?? divisions[0], class_id: classId });
  const [form, setForm] = useState(blank);
  const [photo, setPhoto] = useState<File | null>(null);
  const upload = usePhotoUpload();
  const [errors, setErrors] = useState<StudentFormErrors>({});
  const [general, setGeneral] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<StudentCreateResult | null>(null);
  const [kept, setKept] = useState(false); // the password was copied or printed

  const years = useAsync(listAcademicYears);
  const year = (years.data ?? []).find((y) => (form.academic_year_id ? y.id === form.academic_year_id : y.status === 'ACTIVE'));
  const classes = useAsync(useCallback(() => (year ? getClassOptions(year.id, 'ACTIVE') : Promise.resolve([])), [year]));
  const classOptions = (classes.data ?? []).filter((c) => c.division === form.division);

  useEffect(() => { if (result) document.getElementById('registered-heading')?.focus(); }, [result]);

  const dirty = photo !== null || JSON.stringify(form) !== JSON.stringify(blank);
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

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const found = validateStudentForm(form, year);
    if (errors.photo) found.photo = errors.photo;
    setErrors(found); setGeneral([]);
    if (Object.keys(found).length) return focusFirstError(found);
    setSaving(true);
    try {
      const photoId = photo ? await upload(photo) : null;
      setResult(await createStudent(toPayload(form, year!.id, photoId)));
      onRegistered();
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        const mapped = fromServerDetails(err.details);
        setErrors(mapped.errors); setGeneral(mapped.general);
        focusFirstError(mapped.errors);
      } else {
        setGeneral([err instanceof ApiError ? err.message : 'Unable to register this student. Please try again.']);
      }
    } finally {
      setSaving(false);
    }
  };

  const addAnother = () => { setForm(blank); setPhoto(null); setErrors({}); setGeneral([]); setResult(null); setKept(false); };
  const err = (k: keyof StudentFormErrors) => errors[k];
  const segment = 'rounded-md px-4 py-1.5 text-sm font-semibold transition-colors';

  return (
    <Drawer title={result ? 'Student Registered' : 'Add Student'} busy={saving} mayClose={mayClose} onClose={onClose}>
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

              <StudentFields form={form} set={set} errors={errors} saving={saving} photo={photo}
                onPhoto={(f, e) => { setPhoto(f); setErrors((prev) => (e ? { ...prev, photo: e } : without(prev, 'photo'))); }} />

              <FormSection title="4. Academic Placement">
                {divisions.length > 1 && <div role="group" aria-labelledby="division-label">
                  <span id="division-label" className="mb-1 block text-xs font-semibold">School Division</span>
                  <div className="inline-flex rounded-lg bg-warm-200/70 p-1">
                    {divisions.map((d) => (
                      <button key={d} type="button" aria-pressed={form.division === d} disabled={saving}
                        onClick={() => { set('division', d); set('class_id', ''); }}
                        className={`${segment} ${form.division === d ? 'bg-surface text-teal shadow-sm' : 'text-charcoal-muted hover:text-charcoal'}`}>{d}</button>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-charcoal-muted">Filters the class list.</p>
                </div>}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field id="class_id" label="Class" required error={err('class_id')}>
                    <select {...described('class_id', err('class_id'), false, true)} value={form.class_id} disabled={saving || classes.loading}
                      onChange={(e) => set('class_id', e.target.value)} className={`h-10 pr-8 pl-3 ${controlClass(err('class_id'))}`}>
                      <option value="">{classes.loading ? 'Loading classes…' : `Select ${form.division === 'SHS' ? 'an' : 'a'} ${form.division} class`}</option>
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
    </Drawer>
  );
}
