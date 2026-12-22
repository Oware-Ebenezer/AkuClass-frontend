import type { Division } from '../types';
import type { AdministrativeScope, SchoolType } from '../types/auth';

export const DIVISIONS_OF: Record<SchoolType, Division[]> = { JHS: ['JHS'], SHS: ['SHS'], JHS_SHS: ['JHS', 'SHS'] };

/** The divisions an admin manages: those the school has, limited to the admin's scope (contract §8.1). */
export const managedDivisions = (type: SchoolType, scope: AdministrativeScope | null): Division[] =>
  DIVISIONS_OF[type].filter((d) => scope === 'BOTH' || scope === d);
