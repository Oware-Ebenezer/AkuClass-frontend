import type { Period, PeriodPayload } from '../../types/timetable';
import { ApiError } from '../apiClient';
import { needWholeSchool } from './scope';

// Dev-only data: the school's bell schedule (contract §9.24). The timetable fixture reads the same
// list, so edits here show on the Timetable screen. Validation mirrors what the backend should do.
const delay = () => new Promise((r) => setTimeout(r, 200));
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const seed: [string, string, Period['kind'], string, string][] = [
  ['devotion', 'Devotion', 'ASSEMBLY', '07:30', '08:00'],
  ['p1', 'Period 1', 'LESSON', '08:00', '08:45'],
  ['p2', 'Period 2', 'LESSON', '08:45', '09:30'],
  ['break', 'Break', 'BREAK', '09:30', '10:00'],
  ['p3', 'Period 3', 'LESSON', '10:00', '10:45'],
  ['p4', 'Period 4', 'LESSON', '10:45', '11:30'],
  ['p5', 'Period 5', 'LESSON', '11:30', '12:15'],
  ['lunch', 'Lunch', 'BREAK', '12:15', '13:00'],
  ['p6', 'Period 6', 'LESSON', '13:00', '13:45'],
  ['p7', 'Period 7', 'LESSON', '13:45', '14:30'],
  ['activity', 'Co-curricular', 'ACTIVITY', '14:30', '15:15'],
];
let periods: Period[] = seed.map(([id, label, kind, start_time, end_time], i) => ({ id, label, kind, start_time, end_time, sort_order: i + 1 }));
let next = 1;

export const periodsNow = (): Period[] => [...periods].sort((a, b) => a.sort_order - b.sort_order);

function check(p: PeriodPayload, ignoreId: string | null) {
  if (!p.label.trim()) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Give the period a name.');
  if (!TIME.test(p.start_time) || !TIME.test(p.end_time)) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'Times must be in 24-hour HH:mm form.');
  if (p.end_time <= p.start_time) throw new ApiError('validation', 422, 'VALIDATION_ERROR', 'The period must end after it starts.');
  const clash = periods.find((o) => o.id !== ignoreId && p.start_time < o.end_time && o.start_time < p.end_time);
  if (clash) throw new ApiError('conflict', 409, 'CONFLICT', `This overlaps ${clash.label} (${clash.start_time}–${clash.end_time}).`);
}

// Keep sort_order following the clock, as a school day reads.
function reorder() {
  periods = [...periods].sort((a, b) => a.start_time.localeCompare(b.start_time)).map((p, i) => ({ ...p, sort_order: i + 1 }));
}

export async function listPeriods(): Promise<Period[]> {
  await delay();
  return periodsNow();
}

export async function addPeriod(p: PeriodPayload): Promise<Period> {
  await delay();
  needWholeSchool();
  check(p, null);
  const period: Period = { ...p, label: p.label.trim(), id: `period-${next++}` };
  periods.push(period);
  reorder();
  return periods.find((x) => x.id === period.id) as Period;
}

export async function updatePeriod(id: string, p: PeriodPayload): Promise<Period> {
  await delay();
  needWholeSchool();
  const current = periods.find((x) => x.id === id);
  if (!current) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Period was not found.');
  check(p, id);
  if (current.kind === 'LESSON' && p.kind !== 'LESSON' && (await (await import('./timetable')).periodInUse(id))) {
    throw new ApiError('conflict', 409, 'CONFLICT', 'Lessons are timetabled in this period. Move them before changing its type.');
  }
  periods = periods.map((x) => (x.id === id ? { ...x, ...p, label: p.label.trim() } : x));
  reorder();
  return periods.find((x) => x.id === id) as Period;
}

export async function removePeriod(id: string): Promise<void> {
  await delay();
  needWholeSchool();
  if (!periods.some((x) => x.id === id)) throw new ApiError('not_found', 404, 'RESOURCE_NOT_FOUND', 'Period was not found.');
  if (await (await import('./timetable')).periodInUse(id)) {
    throw new ApiError('conflict', 409, 'CONFLICT', 'Lessons are timetabled in this period. Remove them from the timetable first.');
  }
  periods = periods.filter((x) => x.id !== id);
  reorder();
}
