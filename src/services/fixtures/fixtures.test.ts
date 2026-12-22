import { describe, expect, it } from 'vitest';
import { emptyStudentForm, toPayload } from '../../pages/school-admin/students/add/studentForm';
import { bandFor, gradingNow, totalFor, writeGrading } from './settings';
import { registerStudent } from './students';

// The sample backend stands in for the contract's rules, so screens are built against the right behaviour.
describe('grading (§9.27)', () => {
  it('weights both scores into a total out of 100', () => {
    expect(totalFor({ ...gradingNow(), class_score_weight: 40, exam_score_weight: 60 }, 28, 39)).toBe(69.2);
  });
  it('gives a boundary total the higher grade', () => {
    const g = gradingNow();
    expect([80, 79.9, 40, 39.9, 0].map((t) => bandFor(g, t).grade)).toEqual(['A', 'B', 'E', 'F', 'F']);
  });
  it('refuses weights that do not add up to 100', async () => {
    await expect(writeGrading({ ...gradingNow(), class_score_weight: 60 })).rejects.toMatchObject({ kind: 'validation' });
  });
});

describe('registering a student (§10.2.1)', () => {
  const form = { ...emptyStudentForm, first_name: 'Efua', last_name: 'Quaye', gender: 'FEMALE' as const, admission_date: '2026-09-08', guardian_phone: '244567890', class_id: 'jhs-1a' };
  it('returns a username and a password without lookalike characters, then refuses the same number', async () => {
    const payload = toPayload({ ...form, admission_number: 'AKC-TEST 1' }, 'ay-2026-2027', null);
    const { account } = await registerStudent(payload);
    expect(account.username).toBe('akc0482.akc-test1');
    expect(account.temporary_password).toMatch(/^[^0O1lI]{10}$/);
    await expect(registerStudent(payload)).rejects.toMatchObject({ status: 409, details: [{ field: 'admission_number' }] });
  });
});
