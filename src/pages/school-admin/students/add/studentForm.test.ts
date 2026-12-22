import { describe, expect, it } from 'vitest';
import type { AcademicYear } from '../../../../types/academicYear';
import { emptyStudentForm, fromServerDetails, ghanaPhone, toPayload, validateStudentForm, type StudentFormValues } from './studentForm';

const year: AcademicYear = { id: 'y1', name: '2026/2027', start_date: '2026-09-01', end_date: '2027-07-31', status: 'ACTIVE', terms: [] };
const valid: StudentFormValues = {
  ...emptyStudentForm, first_name: ' Ama ', last_name: 'Mensah', date_of_birth: '2013-04-18', gender: 'FEMALE',
  admission_number: 'AKC-1', admission_date: '2026-09-08', guardian_name: 'Kofi Mensah', guardian_phone: '024 456 7890', class_id: 'c1',
};

describe('ghanaPhone', () => {
  it.each([['024 456 7890'], ['24 456 7890'], ['+233 24 456 7890'], ['233244567890']])('reads %s', (v) => {
    expect(ghanaPhone(v)).toBe('+233244567890');
  });
  it.each([['12345'], ['024 456 78901'], ['']])('refuses "%s"', (v) => { expect(ghanaPhone(v)).toBeNull(); });
});

describe('validateStudentForm', () => {
  it('accepts a complete form without email', () => { expect(validateStudentForm(valid, year)).toEqual({}); });
  it('asks for every required field', () => {
    expect(Object.keys(validateStudentForm(emptyStudentForm, year)).sort()).toEqual([
      'admission_date', 'admission_number', 'class_id', 'date_of_birth', 'first_name', 'gender', 'guardian_name', 'guardian_phone', 'last_name']);
  });
  it('accepts the first and last day of the year and refuses the day before', () => {
    const on = (admission_date: string) => validateStudentForm({ ...valid, admission_date }, year).admission_date;
    expect(on('2026-09-01')).toBeUndefined();
    expect(on('2027-07-31')).toBeUndefined();
    expect(on('2026-08-31')).toMatch('2026/2027');
  });
  it('refuses a future birth date and a bad email', () => {
    expect(validateStudentForm({ ...valid, date_of_birth: '2999-01-01', email: 'ama@' }, year)).toMatchObject({ date_of_birth: expect.any(String), email: expect.any(String) });
  });
});

describe('toPayload', () => {
  it('trims, sends blanks as null and nests the enrollment', () => {
    expect(toPayload(valid, 'y1', null)).toMatchObject({
      first_name: 'Ama', other_names: null, email: null, phone: null, guardian_phone: '+233244567890', enrollment: { class_id: 'c1', academic_year_id: 'y1' } });
  });
  it('sends only contract fields', () => {
    const sent = toPayload(valid, 'y1', null);
    expect(sent).not.toHaveProperty('division');
    expect(sent).not.toHaveProperty('guardian_same_address');
  });
  it("copies the student's address when asked", () => {
    expect(toPayload({ ...valid, address: 'Adenta', guardian_address: 'Old', guardian_same_address: true }, 'y1', null).guardian_address).toBe('Adenta');
  });
});

describe('fromServerDetails', () => {
  it('puts nested and photo errors on their fields and keeps the rest', () => {
    expect(fromServerDetails([
      { field: 'enrollment.class_id', code: 'NOT_FOUND', message: 'No class' },
      { field: 'photo_file_id', code: 'INVALID', message: 'Bad photo' },
      { field: null, code: 'INVALID', message: 'Other' },
    ])).toEqual({ errors: { class_id: 'No class', photo: 'Bad photo' }, general: ['Other'] });
  });
});
