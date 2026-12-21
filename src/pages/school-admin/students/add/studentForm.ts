import type { AcademicYear } from '../../../../types/academicYear';
import type { FieldError } from '../../../../types/api';
import type { Gender, SchoolSection, StudentCreatePayload } from '../../../../types/student';

// Form values as typed. Field names follow the request body (docs/api-contract.md §10.2.1) where there is one.
export interface StudentFormValues {
  first_name: string;
  other_names: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender | '';
  admission_number: string;
  admission_date: string;
  email: string;
  phone: string;
  address: string;
  guardian_name: string;
  guardian_relationship: string;
  guardian_phone: string;
  guardian_email: string;
  guardian_address: string;
  guardian_same_address: boolean;
  division: SchoolSection; // filters the class list only; not sent
  class_id: string;
  academic_year_id: string; // '' until chosen: the active year is used
}
export type StudentFormField = keyof StudentFormValues | 'photo';
export type StudentFormErrors = Partial<Record<StudentFormField, string>>;

export const emptyStudentForm: StudentFormValues = {
  first_name: '', other_names: '', last_name: '', date_of_birth: '', gender: '', admission_number: '', admission_date: '',
  email: '', phone: '', address: '', guardian_name: '', guardian_relationship: '', guardian_phone: '', guardian_email: '',
  guardian_address: '', guardian_same_address: false, division: 'JHS', class_id: '', academic_year_id: '',
};

// Order of the fields on screen, so the first error gets focus.
export const FIELD_ORDER: StudentFormField[] = [
  'first_name', 'other_names', 'last_name', 'date_of_birth', 'gender', 'admission_number', 'admission_date', 'photo',
  'email', 'phone', 'address', 'guardian_name', 'guardian_relationship', 'guardian_phone', 'guardian_email', 'guardian_address',
  'class_id', 'academic_year_id',
];

/** Ghana numbers are typed after a fixed +233; returns E.164, or null if it is not 9 digits. */
export function ghanaPhone(local: string): string | null {
  const digits = local.replace(/\D/g, '').replace(/^233/, '').replace(/^0/, '');
  return /^\d{9}$/.test(digits) ? `+233${digits}` : null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const today = () => new Date().toISOString().slice(0, 10);

// For usability only; the backend repeats every check (§13).
export function validateStudentForm(v: StudentFormValues, year: AcademicYear | undefined): StudentFormErrors {
  const e: StudentFormErrors = {};
  const need = (k: keyof StudentFormValues, message: string) => { if (!String(v[k]).trim()) e[k] = message; };
  need('first_name', 'Enter the first name.');
  need('last_name', 'Enter the last name.');
  need('date_of_birth', 'Enter the date of birth.');
  if (v.date_of_birth && v.date_of_birth >= today()) e.date_of_birth = 'The date of birth must be in the past.';
  if (!v.gender) e.gender = 'Choose a gender.';
  need('admission_number', 'Enter the admission number.');
  need('admission_date', 'Enter the admission date.');
  if (v.email.trim() && !EMAIL.test(v.email.trim())) e.email = 'Enter a valid email address, or leave it blank.';
  if (v.phone.trim() && !ghanaPhone(v.phone)) e.phone = 'Enter a 9-digit number after +233, or leave it blank.';
  need('guardian_name', "Enter the guardian's name.");
  if (!v.guardian_phone.trim()) e.guardian_phone = "Enter the guardian's phone number.";
  else if (!ghanaPhone(v.guardian_phone)) e.guardian_phone = 'Enter a 9-digit number after +233.';
  if (v.guardian_email.trim() && !EMAIL.test(v.guardian_email.trim())) e.guardian_email = 'Enter a valid email address, or leave it blank.';
  need('class_id', 'Choose a class.');
  if (!year) e.academic_year_id = 'Choose an academic year.';
  else if (v.admission_date && (v.admission_date < year.start_date || v.admission_date > year.end_date))
    e.admission_date = `The admission date must fall within ${year.name}.`;
  return e;
}

const opt = (s: string) => s.trim() || null;

export function toPayload(v: StudentFormValues, academicYearId: string, photoFileId: string | null): StudentCreatePayload {
  return {
    first_name: v.first_name.trim(), other_names: opt(v.other_names), last_name: v.last_name.trim(),
    date_of_birth: v.date_of_birth, gender: v.gender as Gender,
    admission_number: v.admission_number.trim(), admission_date: v.admission_date,
    email: opt(v.email)?.toLowerCase() ?? null, phone: v.phone.trim() ? ghanaPhone(v.phone) : null, address: opt(v.address),
    photo_file_id: photoFileId,
    guardian_name: v.guardian_name.trim(), guardian_relationship: opt(v.guardian_relationship),
    guardian_phone: ghanaPhone(v.guardian_phone)!, guardian_email: opt(v.guardian_email)?.toLowerCase() ?? null,
    guardian_address: v.guardian_same_address ? opt(v.address) : opt(v.guardian_address),
    enrollment: { class_id: v.class_id, academic_year_id: academicYearId },
  };
}

// Maps the backend's `details` (§4.5) onto the form's fields; anything unmatched is returned as a general message.
export function fromServerDetails(details: FieldError[]): { errors: StudentFormErrors; general: string[] } {
  const errors: StudentFormErrors = {};
  const general: string[] = [];
  for (const d of details) {
    const key = d.field === 'photo_file_id' || d.field === 'file' ? 'photo' : d.field?.replace(/^enrollment\./, '');
    if (key && (FIELD_ORDER as string[]).includes(key)) errors[key as StudentFormField] ??= d.message;
    else general.push(d.message);
  }
  return { errors, general };
}
