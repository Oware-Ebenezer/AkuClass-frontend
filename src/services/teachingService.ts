import type { MyClass, MyTimetable, TeacherDashboard } from '../types/teaching';
import { USE_FIXTURES, apiGet } from './apiClient';

// What only a teacher asks for (docs/api-contract.md §7.6). Everything else uses the endpoints shared with admins.
const fx = () => import('./fixtures/teaching');

export async function getMyClasses(): Promise<MyClass[]> {
  if (USE_FIXTURES) return (await fx()).myClasses();
  return apiGet<MyClass[]>('/me/classes');
}

export async function getMyTimetable(): Promise<MyTimetable> {
  if (USE_FIXTURES) return (await fx()).myTimetable();
  return apiGet<MyTimetable>('/me/timetable');
}

export async function getTeacherDashboard(): Promise<TeacherDashboard> {
  if (USE_FIXTURES) return (await fx()).teacherDashboard();
  return apiGet<TeacherDashboard>('/dashboard/teacher');
}
