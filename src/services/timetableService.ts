import type { ClassTimetable, Period, PeriodPayload, TimetableEntry, TimetableEntryPayload } from '../types/timetable';
import { USE_FIXTURES, apiDelete, apiGet, apiPatch, apiPost } from './apiClient';

const fx = () => import('./fixtures/timetable');

export async function getClassTimetable(classId: string): Promise<ClassTimetable> {
  if (USE_FIXTURES) return (await fx()).getTimetable(classId);
  return apiGet<ClassTimetable>(`/classes/${encodeURIComponent(classId)}/timetable`);
}

export async function createTimetableEntry(payload: TimetableEntryPayload): Promise<TimetableEntry> {
  if (USE_FIXTURES) return (await fx()).addEntry(payload);
  return apiPost<TimetableEntry>('/timetable', payload);
}

export async function updateTimetableEntry(id: string, payload: TimetableEntryPayload): Promise<TimetableEntry> {
  if (USE_FIXTURES) return (await fx()).updateEntry(id, payload);
  return apiPatch<TimetableEntry>(`/timetable/${encodeURIComponent(id)}`, payload);
}

export async function deleteTimetableEntry(id: string): Promise<void> {
  if (USE_FIXTURES) return (await fx()).removeEntry(id);
  return apiDelete(`/timetable/${encodeURIComponent(id)}`);
}

// The school's bell schedule (contract §9.24, §10.9).
const periodsFx = () => import('./fixtures/periods');

export async function listPeriods(): Promise<Period[]> {
  if (USE_FIXTURES) return (await periodsFx()).listPeriods();
  return apiGet<Period[]>('/periods');
}

export async function createPeriod(payload: PeriodPayload): Promise<Period> {
  if (USE_FIXTURES) return (await periodsFx()).addPeriod(payload);
  return apiPost<Period>('/periods', payload);
}

export async function updatePeriod(id: string, payload: PeriodPayload): Promise<Period> {
  if (USE_FIXTURES) return (await periodsFx()).updatePeriod(id, payload);
  return apiPatch<Period>(`/periods/${encodeURIComponent(id)}`, payload);
}

export async function deletePeriod(id: string): Promise<void> {
  if (USE_FIXTURES) return (await periodsFx()).removePeriod(id);
  return apiDelete(`/periods/${encodeURIComponent(id)}`);
}
