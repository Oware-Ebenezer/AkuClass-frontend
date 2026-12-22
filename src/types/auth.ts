import type { AccountStatus, Division, UserRole } from './index';

// Contract §8.1 and §7.5.
export type SchoolType = 'JHS' | 'SHS' | 'JHS_SHS';
export type AdministrativeScope = 'JHS' | 'SHS' | 'BOTH';

// GET /auth/me (contract §6.5).
export interface CurrentUser {
  id: string;
  display_name: string;
  role: UserRole;
  status: AccountStatus;
  must_change_password: boolean;
  administrative_scope: AdministrativeScope | null;
  school: { id: string; name: string; code: string; school_type: SchoolType; logo_url: string | null } | null;
  academic_context: {
    academic_year: { id: string; name: string } | null;
    terms: { id: string; name: string; division: Division }[]; // the active term of each division
  } | null;
}

// Contract §6.6. The new password needs at least 8 characters.
export const MIN_PASSWORD_LENGTH = 8;
export interface ChangePasswordPayload { current_password: string; new_password: string; }
// Contract §6.11: the token comes from the emailed link.
export interface ResetPasswordPayload { token: string; new_password: string; }
