import type { MenuAction } from '../components/ui/ActionMenu';
import type { AccountStatus } from '../types';

export const STATUS_CHANGE: Record<AccountStatus, { menu: string; icon: string; title: (name: string) => string; confirm: string; body: string }> = {
  ACTIVE: { menu: 'Make active', icon: 'check_circle', title: (n) => `Make ${n} active?`, confirm: 'Make Active', body: 'They can sign in again.' },
  INACTIVE: { menu: 'Make inactive', icon: 'person_off', title: (n) => `Make ${n} inactive?`, confirm: 'Make Inactive', body: 'For someone who has left the school. They can no longer sign in. Their records are kept, and you can make them active again.' },
  SUSPENDED: { menu: 'Suspend', icon: 'block', title: (n) => `Suspend ${n}?`, confirm: 'Suspend', body: 'For a temporary stop. They cannot sign in until you make them active again. Their records are kept.' },
};

/** The menu items that change a student's or teacher's status. */
export const statusActions = (current: AccountStatus, choose: (next: AccountStatus) => void): MenuAction[] =>
  (['ACTIVE', 'SUSPENDED', 'INACTIVE'] as const).filter((s) => s !== current && !(current === 'INACTIVE' && s === 'SUSPENDED'))
    .map((s) => ({ label: STATUS_CHANGE[s].menu, icon: STATUS_CHANGE[s].icon, danger: s !== 'ACTIVE', run: () => choose(s) }));
