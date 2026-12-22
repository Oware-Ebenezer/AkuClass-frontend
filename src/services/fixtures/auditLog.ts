import type { PaginatedResponse } from '../../types/api';
import type { AuditEntry, AuditListParams, AuditOutcome } from '../../types/platform';
import { ApiError } from '../apiClient';
import { signedIn } from './auth';

// Dev-only audit log (contract §9.23, §10.20): made-up earlier entries, then what the sample Super Admin does.
export function needSuperAdmin() {
  if (signedIn()?.role !== 'SUPER_ADMIN') throw new ApiError('forbidden', 403, 'FORBIDDEN');
}

const SCHOOLS = [{ id: 'sch-1', name: 'AkuClass Academy' }, { id: 'sch-2', name: 'Sample JHS' }, { id: 'sch-3', name: 'Sample SHS' }];
const ACTORS: AuditEntry['actor'][] = [
  { id: 'usr-1', display_name: 'Ama Mensah', role: 'SCHOOL_ADMIN' }, { id: 'usr-7', display_name: 'Abena Badu', role: 'SCHOOL_ADMIN' }, { id: 'usr-8', display_name: 'Samuel Darko', role: 'SCHOOL_ADMIN' },
];
const KINDS: [action: string, outcome: AuditOutcome, error: string | null, fields: string[]][] = [
  ['student.create', 'SUCCESS', null, ['first_name', 'last_name', 'admission_number', 'guardian_phone']],
  ['teacher.update', 'REFUSED', 'OUT_OF_SCOPE', ['phone']],
  ['result.update', 'SUCCESS', null, ['class_score', 'exam_score']],
  ['student.export', 'SUCCESS', null, []],
  ['auth.login', 'SUCCESS', null, []],
  ['class.create', 'REFUSED', 'CONFLICT', ['name', 'level']],
  ['announcement.create', 'FAILED', 'INTERNAL_ERROR', ['title', 'content', 'audiences']],
];
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const entries: AuditEntry[] = Array.from({ length: 60 }, (_, i) => {
  const [action, outcome, error_code, fields] = KINDS[i % KINDS.length];
  const who = i % 3;
  return {
    id: `log-${i}`, created_at: new Date(Date.now() - (i + 1) * 5.3 * 3_600_000).toISOString(), school: SCHOOLS[who], actor: ACTORS[who], action, entity_type: action.split('.')[0],
    entity_id: outcome === 'SUCCESS' ? uuid(900 + i) : null, outcome, error_code, fields, request_id: uuid(i), ip_address: `203.0.113.${10 + who}`,
  };
});

export function record(action: string, school: { id: string; name: string } | null, entityId: string | null, fields: string[] = [], refused: string | null = null) {
  const me = signedIn();
  const n = entries.length;
  entries.unshift({
    id: `log-${n}`, created_at: new Date().toISOString(), school: school && { id: school.id, name: school.name }, actor: me ? { id: me.id, display_name: me.display_name, role: me.role } : null,
    action, entity_type: action.split('.')[0], entity_id: entityId, outcome: refused ? 'REFUSED' : 'SUCCESS', error_code: refused, fields, request_id: uuid(n), ip_address: '203.0.113.99',
  });
}

export async function queryAuditLog(p: AuditListParams): Promise<PaginatedResponse<AuditEntry>> {
  await new Promise((r) => setTimeout(r, 200));
  needSuperAdmin();
  const day = (iso: string) => iso.slice(0, 10);
  const rows = entries.filter((e) => (!p.school_id || e.school?.id === p.school_id) && (!p.actor_user_id || e.actor?.id === p.actor_user_id) && (!p.action || e.action === p.action)
    && (!p.outcome || e.outcome === p.outcome) && (!p.request_id || e.request_id === p.request_id) && (!p.from || day(e.created_at) >= p.from) && (!p.to || day(e.created_at) <= p.to));
  return {
    success: true, data: rows.slice((p.page - 1) * p.page_size, p.page * p.page_size),
    pagination: { page: p.page, page_size: p.page_size, total: rows.length, total_pages: Math.max(1, Math.ceil(rows.length / p.page_size)) },
  };
}
