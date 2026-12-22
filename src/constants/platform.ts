import type { SelectOption } from '../components/ui/Select';
import type { AdministrativeScope, SchoolType } from '../types/auth';
import type { AttentionReason, AuditOutcome, SchoolStatus } from '../types/platform';

export const SCHOOL_TYPE_LABEL: Record<SchoolType, string> = { JHS: 'JHS only', SHS: 'SHS only', JHS_SHS: 'JHS and SHS' };
export const SCHOOL_TYPES: SelectOption[] = (['JHS_SHS', 'JHS', 'SHS'] as const).map((value) => ({ value, label: SCHOOL_TYPE_LABEL[value] }));
export const SCHOOL_STATUS_LABEL: Record<SchoolStatus, string> = { ACTIVE: 'Active', SUSPENDED: 'Suspended' };

export const SCOPE_LABEL: Record<AdministrativeScope, string> = { BOTH: 'JHS and SHS', JHS: 'JHS', SHS: 'SHS' };
/** The scopes a school's admin can have, the usual one first (contract §8.1). */
export const scopesFor = (type: SchoolType): AdministrativeScope[] => (type === 'JHS_SHS' ? ['BOTH', 'JHS', 'SHS'] : [type]);

export const ATTENTION: Record<AttentionReason, string> = {
  NO_ACTIVE_ADMIN: 'No active admin, so nobody can run the school on AkuClass.',
  NO_ACTIVE_YEAR: 'No active academic year, so students cannot be registered yet.',
  NO_COMBINED_ADMIN: 'No admin manages both JHS and SHS, so decisions for the whole school are blocked.',
};

export const OUTCOME: Record<AuditOutcome, { label: string; tone: 'teal' | 'orange' | 'danger' }> = {
  SUCCESS: { label: 'Done', tone: 'teal' }, REFUSED: { label: 'Refused', tone: 'orange' }, FAILED: { label: 'Failed', tone: 'danger' },
};
/** "school_admin.reset_password" → "School admin: reset password" */
export const actionLabel = (action: string) => {
  const text = action.replace('.', ': ').replaceAll('_', ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
};
