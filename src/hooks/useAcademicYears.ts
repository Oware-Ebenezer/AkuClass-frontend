import { useSession } from '../context/session';
import { listAcademicYears } from '../services/academicYearService';
import { useAsync } from './useAsync';

/** The school's academic years with their terms, and options for a year filter. Until they load, the active year is offered. */
export function useAcademicYears() {
  const { year } = useSession();
  const years = useAsync(listAcademicYears);
  const list = years.data ?? (year ? [year] : []);
  return { ...years, options: list.map((y) => ({ value: y.id, label: y.name })) };
}
