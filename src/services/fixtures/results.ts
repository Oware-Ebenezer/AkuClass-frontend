import type { PaginatedResponse } from '../../types/api';
import type { ResultContext, ResultCorrection, ResultListParams, ResultRow, ResultsSummary, SaveResultPayload } from '../../types/result';
import type { Student } from '../../types/student';
import { ApiError } from '../apiClient';
import { activeYear, closedInSample, hasSampleRecords, startedInSample, termOf } from './calendarStore';
import { signedIn } from './auth';
import { bandFor, gradingFor, hasGrading, totalFor } from './settings';
import { canSeeClass, divisionOfClass, hasSubject, hasWholeClass, needAdmin, outOfScope, scopeNow, teacherNow } from './scope';
import { rollIn } from './students';

// Dev-only data. Maximums, totals and grades come from the "backend" (this file and the grading
// settings fixture), never the UI.
const MAX_T = 100;
const overrides = new Map<string, SaveResultPayload>();
const corrections = new Map<string, ResultCorrection[]>(); // newest first (contract §9.31)
const delay = () => new Promise((r) => setTimeout(r, 200));
const key = (c: ResultContext, sid: string) => [c.academic_year_id, c.term_id, c.class_id, c.subject_id, sid].join('|');
const remarkFor = (label: string) => `${label} work this term.`;

/** One student's result, whichever class they are in now: past years are read through the class of that year. */
export function resultFor(c: ResultContext, s: Student): ResultRow {
  const status = termOf(c.term_id)?.status ?? 'PLANNED';
  const g = gradingFor(c.term_id);
  const { class_score_max: MAX_C, exam_score_max: MAX_E } = g;
  const seed = [...(c.subject_id + c.term_id)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 50;
  const num = Number(s.admission_number.slice(-5)) || 0;
  const k = key(c, s.id);
  const ov = overrides.get(k);
  const base = { student_id: s.id, admission_number: s.admission_number, display_name: s.display_name, photo_url: s.photo_url, class_score_max: MAX_C, exam_score_max: MAX_E, total_max: MAX_T, corrected: corrections.has(k) };
  if (status === 'PLANNED' || (!ov && !startedInSample(c.term_id)) || (!ov && (num * 7 + seed) % 100 < 10)) return { ...base, result_id: null, class_score: null, exam_score: null, total: null, grade: null, grade_label: null, remark: null };
  // A saved score above a since-lowered maximum is capped, as a migration would have to decide.
  const cs = Math.min(MAX_C, ov ? ov.class_score : Math.round(MAX_C * (0.5 + ((num * 3 + seed) % 45) / 100)));
  const es = Math.min(MAX_E, ov ? ov.exam_score : Math.round(MAX_E * (0.45 + ((num * 5 + seed) % 50) / 100)));
  const total = totalFor(g, cs, es);
  const band = bandFor(g, total);
  return { ...base, result_id: k, class_score: cs, exam_score: es, total, grade: band.grade, grade_label: band.label, remark: ov ? ov.remark : remarkFor(band.label) };
}

function rowsFor(c: ResultContext): ResultRow[] {
  const division = divisionOfClass(c.class_id);
  if (!canSeeClass(c.class_id)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  if (!hasWholeClass(c.class_id) && !hasSubject(c.class_id, c.subject_id)) throw outOfScope('You can read results only for the subjects you teach.');
  if (termOf(c.term_id)?.division !== division) throw new ApiError('validation', 422, 'VALIDATION_ERROR', `Choose a term of the ${division} calendar.`);
  const now = c.academic_year_id === activeYear()?.id;
  return rollIn(c.class_id, c.academic_year_id).filter((s) => !now || s.status === 'ACTIVE')
    .sort((a, b) => a.display_name.localeCompare(b.display_name)).map((s) => resultFor(c, s));
}

export async function queryResults(p: ResultListParams): Promise<PaginatedResponse<ResultRow>> {
  await delay();
  const q = p.search?.trim().toLowerCase();
  const rows = rowsFor(p).filter((r) => (!q || r.display_name.toLowerCase().includes(q) || r.admission_number.toLowerCase().includes(q)) &&
    (!p.entry || (p.entry === 'ENTERED' ? r.result_id !== null : r.result_id === null)));
  return {
    success: true, data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}

// Released classes. In the sample data, every closed term was released on its last day.
const releases = new Map<string, string>();
const releasedAt = (c: Pick<ResultContext, 'class_id' | 'term_id'>) => {
  const term = termOf(c.term_id);
  return releases.get(`${c.class_id}|${c.term_id}`) ?? (term && closedInSample(term.id) ? `${term.end_date}T12:00:00Z` : null);
};

export const isReleased = (c: Pick<ResultContext, 'class_id' | 'term_id'>) => releasedAt(c) !== null;
export function entryCount(c: ResultContext) { const rows = rowsFor(c); return { entered: rows.filter((r) => r.result_id !== null).length, students: rows.length }; }
/** Whether a term has results, made-up ones included, and whether a student has one that was entered here. */
export const hasResults = (termId: string) => (startedInSample(termId) && hasSampleRecords()) || [...overrides.keys()].some((k) => k.split('|')[1] === termId);
export const hasOwnResult = (studentId: string, termId: string) => [...overrides.keys()].some((k) => k.split('|')[1] === termId && k.endsWith(`|${studentId}`));

export async function releaseResults(p: { class_id: string; term_id: string }): Promise<void> {
  await delay();
  needAdmin();
  const division = divisionOfClass(p.class_id);
  if (!canSeeClass(p.class_id)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Class was not found.');
  const term = termOf(p.term_id);
  if (term?.division !== division) throw new ApiError('validation', 422, 'VALIDATION_ERROR', `Choose a term of the ${division} calendar.`);
  if (term.status === 'PLANNED') throw new ApiError('conflict', 409, 'CONFLICT', 'This term has not started, so there are no results to publish.');
  if (releasedAt(p)) throw new ApiError('conflict', 409, 'CONFLICT', 'These results have already been published.');
  releases.set(`${p.class_id}|${p.term_id}`, new Date().toISOString());
}

export async function resultsSummary(c: ResultContext): Promise<ResultsSummary> {
  await delay();
  const rows = rowsFor(c);
  const entered = rows.filter((r) => r.total !== null);
  const totals = entered.map((r) => r.total as number);
  const counts = new Map<string, number>();
  entered.forEach((r) => counts.set(r.grade as string, (counts.get(r.grade as string) ?? 0) + 1));
  return {
    released_at: releasedAt(c),
    expected: rows.length, entered: entered.length, total_max: MAX_T,
    average: totals.length ? Math.round((totals.reduce((a, b) => a + b, 0) / totals.length) * 10) / 10 : null,
    highest: totals.length ? Math.max(...totals) : null, lowest: totals.length ? Math.min(...totals) : null,
    distribution: gradingFor(c.term_id).grade_bands.map((b) => b.grade).filter((g) => counts.has(g)).map((g) => ({ grade: g, count: counts.get(g) as number })),
  };
}

export async function correctionsOf(resultId: string): Promise<ResultCorrection[]> {
  await delay();
  const [academic_year_id, term_id, class_id, subject_id] = resultId.split('|');
  rowsFor({ academic_year_id, term_id, class_id, subject_id });
  return corrections.get(resultId) ?? [];
}

export async function saveResult(c: ResultContext, studentId: string, p: SaveResultPayload): Promise<ResultRow> {
  await delay();
  const old = rowsFor(c).find((r) => r.student_id === studentId); // also refuses a class outside the scope
  const status = termOf(c.term_id)?.status;
  const correcting = status === 'CLOSED';
  if (!hasSubject(c.class_id, c.subject_id)) throw outOfScope('Only the teacher of this subject or an admin can enter its results.');
  if (status === 'PLANNED' || (correcting && teacherNow())) throw new ApiError('conflict', 409, 'CONFLICT', correcting ? 'This term is closed, so only an admin can correct its results.' : 'This term has not started, so results cannot be entered yet.');
  if (teacherNow() && releasedAt(c)) throw new ApiError('conflict', 409, 'CONFLICT', 'These results have been published, so only an admin can correct them.');
  if (!hasGrading()) throw new ApiError('conflict', 409, 'CONFLICT', 'Save the grading settings before entering results.');
  if (!old) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Student was not found.');
  if (correcting && !p.reason?.trim()) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Give the reason for this correction.', [{ field: 'reason', code: 'REQUIRED', message: 'Give the reason for this correction.' }]);
  // The JHS years of a student who moved up are corrected by an admin of both (contract §7.5).
  if (correcting && !scopeNow().managesSchool && rollIn(c.class_id, c.academic_year_id).find((s) => s.id === studentId)?.division !== divisionOfClass(c.class_id)) throw outOfScope('This student has moved to the other division, so only an admin who manages both can correct this.');
  const { class_score_max: MAX_C, exam_score_max: MAX_E } = gradingFor(c.term_id);
  if (!(p.class_score >= 0 && p.class_score <= MAX_C)) throw new ApiError('validation', 422, 'VALIDATION_ERROR', `The class score must be between 0 and ${MAX_C}.`);
  if (!(p.exam_score >= 0 && p.exam_score <= MAX_E)) throw new ApiError('validation', 422, 'VALIDATION_ERROR', `The exam score must be between 0 and ${MAX_E}.`);
  const id = key(c, studentId);
  overrides.set(id, { class_score: p.class_score, exam_score: p.exam_score, remark: p.remark });
  if (correcting) {
    const me = signedIn();
    corrections.set(id, [{
      id: `cor-${id}-${corrections.get(id)?.length ?? 0}`, old_class_score: old.class_score, new_class_score: p.class_score, old_exam_score: old.exam_score, new_exam_score: p.exam_score,
      old_remark: old.remark, new_remark: p.remark, reason: p.reason!.trim(), corrected_by: me ? { id: me.id, display_name: me.display_name } : null, corrected_at: new Date().toISOString(),
    }, ...(corrections.get(id) ?? [])]);
  }
  return rowsFor(c).find((r) => r.student_id === studentId)!;
}
