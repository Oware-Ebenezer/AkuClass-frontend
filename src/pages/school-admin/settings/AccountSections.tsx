import { useState } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { Icon } from '../../../components/ui/Icon';
import { useSession } from '../../../context/session';
import { changePassword } from '../../../services/authService';
import { Notice } from '../../auth/AuthLayout';
import { PasswordForm } from '../../auth/PasswordForm';
import { SettingsSection } from './SettingsSection';

const ROLE_LABEL: Record<string, string> = { SUPER_ADMIN: 'Super Admin', SCHOOL_ADMIN: 'School Administrator', TEACHER: 'Teacher', STUDENT: 'Student' };

const ReadOnly = ({ label, value }: { label: string; value: string }) => (
  <div>
    <span className="mb-1 block text-xs font-semibold text-charcoal-lighter">{label}</span>
    <div className="flex h-10 items-center justify-between rounded-lg bg-warm-100 px-3 text-charcoal-lighter">
      <span className="truncate">{value}</span><Icon name="lock" size={16} className="text-charcoal-muted" />
    </div>
  </div>
);

// Read-only: the contract has no endpoint for editing your own profile (§6.5 only reads it).
export function ProfileSection() {
  const { user, schoolName, isSuperAdmin } = useSession();
  return (
    <SettingsSection id="profile" icon="account_circle" title="Profile" description={isSuperAdmin ? 'Your name and role on AkuClass.' : "Your name and role as the school's records hold them."}>
      <div className="flex items-center gap-4 rounded-xl bg-warm-100 p-4">
        <Avatar name={user.displayName} src={user.avatarUrl} />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{user.displayName}</p>
          <Badge tone="teal">{ROLE_LABEL[user.role] ?? user.role}</Badge>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ReadOnly label="Full name" value={user.displayName} />
        <ReadOnly label="Role" value={ROLE_LABEL[user.role] ?? user.role} />
        {!isSuperAdmin && <ReadOnly label="School" value={schoolName} />}
      </div>
      <p className="text-xs text-charcoal-muted">{isSuperAdmin ? 'Super Admin accounts are changed only on the AkuClass server.' : 'To correct your name or role, contact the person who manages accounts for your school.'}</p>
    </SettingsSection>
  );
}

export function PasswordSection() {
  const [done, setDone] = useState(false);
  return (
    <SettingsSection id="security" icon="shield_lock" title="Password" description="Change the password you sign in with.">
      <div className="max-w-sm">
        {done && <Notice tone="info">Password changed. You were signed out on your other devices.</Notice>}
        <PasswordForm current="Current password" submit="Change password"
          onSubmit={async (next, current) => { setDone(false); await changePassword({ current_password: current, new_password: next }); setDone(true); }} />
      </div>
    </SettingsSection>
  );
}
