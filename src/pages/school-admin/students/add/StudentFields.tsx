import { Field, FormSection, PhoneInput, TextArea, TextInput } from './fields';
import { PhotoPicker } from './PhotoPicker';
import type { StudentFormErrors, StudentFormValues } from './studentForm';

interface Props {
  form: StudentFormValues;
  set: <K extends keyof StudentFormValues>(key: K, value: StudentFormValues[K]) => void;
  errors: StudentFormErrors;
  saving: boolean;
  photo: File | null;
  onPhoto: (file: File | null, error?: string) => void;
}

/** The student's own, contact and guardian details: the same when adding and when editing. */
export function StudentFields({ form, set, errors, saving, photo, onPhoto }: Props) {
  const err = (k: keyof StudentFormErrors) => errors[k];
  const text = (k: keyof StudentFormValues, extra: { placeholder?: string; type?: string; autoComplete?: string; max?: string; hint?: boolean; required?: boolean } = {}) =>
    <TextInput id={k} value={String(form[k])} onValue={(v) => set(k, v as never)} error={err(k)} disabled={saving} {...extra} />;
  return (
    <>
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
                <label key={g} className={`flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm font-semibold has-[:checked]:border-teal has-[:checked]:bg-teal-pale has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal ${err('gender') ? 'border-danger' : 'border-warm-200 bg-warm-100'}`}>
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
          onChange={onPhoto} />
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
    </>
  );
}
