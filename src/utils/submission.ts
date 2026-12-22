import type { SubmissionRow } from '../types/assignment';

/** Whether the work came in after the deadline. A graded submission no longer says so in its status (contract §9.14). */
export const isLate = (s: Pick<SubmissionRow, 'status' | 'submitted_at'>, deadline: string) =>
  s.status === 'LATE' || (s.submitted_at !== null && new Date(s.submitted_at) > new Date(deadline));
