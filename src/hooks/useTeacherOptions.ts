import { useCallback } from 'react';
import { listTeachers } from '../services/teacherService';
import { fetchAllPages } from '../utils/query';
import { useAsync } from './useAsync';

/** The active teachers this admin may choose, for a <Select>. */
export function useTeacherOptions() {
  const teachers = useAsync(useCallback(() => fetchAllPages((page, size) => listTeachers({ page, page_size: size, status: 'ACTIVE' })), []));
  return { ...teachers, options: (teachers.data ?? []).map((t) => ({ value: t.id, label: `${t.display_name} (${t.staff_number})` })) };
}
