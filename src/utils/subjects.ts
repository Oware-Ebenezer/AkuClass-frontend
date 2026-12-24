import type { Division } from '../types';

/** Choices for a subject filter. English of JHS and English of SHS are two subjects, so where both are listed the division is added. */
export function subjectOptions(subjects: { id: string; name: string; level: Division }[]) {
  const both = new Set(subjects.map((s) => s.level)).size > 1;
  return subjects.map((s) => ({ value: s.id, label: both ? `${s.name} (${s.level})` : s.name }));
}
