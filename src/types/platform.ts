import type { AccountStatus, SignInAccount, UserRole } from './index';
import type { AdministrativeScope, SchoolType } from './auth';

// What only a Super Admin reads and changes (contract §7.1, §10.12, §10.18–§10.20).

export type SchoolStatus = 'ACTIVE' | 'SUSPENDED';

export interface SchoolListItem {
  id: string;
  name: string;
  code: string;
  school_type: SchoolType;
  status: SchoolStatus;
  counts: { students: number; teachers: number; active_admins: number }; // active people only
  created_at: string;
}

export interface SchoolDetail extends SchoolListItem {
  address: string | null;
  phone: string | null;
  email: string | null;
  active_academic_year: { id: string; name: string } | null;
}

export interface SchoolPayload { name: string; code: string; school_type: SchoolType; address: string | null; phone: string | null; email: string | null; }

export interface SchoolListParams { page: number; page_size: number; search?: string; status?: SchoolStatus; school_type?: SchoolType; }

export interface SchoolAdmin {
  id: string;
  school_id: string;
  first_name: string;
  other_names: string | null;
  last_name: string;
  display_name: string;
  email: string;
  administrative_scope: AdministrativeScope;
  status: AccountStatus;
  must_change_password: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface AdminPayload { first_name: string; other_names: string | null; last_name: string; email: string; administrative_scope: AdministrativeScope; }
export interface AdminCreateResult { admin: SchoolAdmin; account: SignInAccount; }

export type AuditOutcome = 'SUCCESS' | 'REFUSED' | 'FAILED';

export interface AuditEntry {
  id: string;
  created_at: string;
  school: { id: string; name: string } | null;
  actor: { id: string; display_name: string; role: UserRole } | null;
  action: string; // "<entity type>.<what was done>"
  entity_type: string;
  entity_id: string | null;
  outcome: AuditOutcome;
  error_code: string | null;
  fields: string[]; // names only, never values
  request_id: string;
  ip_address: string | null;
}

export interface AuditListParams {
  page: number;
  page_size: number;
  school_id?: string;
  actor_user_id?: string;
  action?: string;
  outcome?: AuditOutcome;
  request_id?: string;
  from?: string; // dates, both included
  to?: string;
}

export type AttentionReason = 'NO_ACTIVE_ADMIN' | 'NO_ACTIVE_YEAR' | 'NO_COMBINED_ADMIN';

export interface PlatformDashboard {
  schools: { total: number; active: number; suspended: number };
  students: number;
  teachers: number;
  school_admins: number;
  attention: { school: { id: string; name: string }; reasons: AttentionReason[] }[];
}
