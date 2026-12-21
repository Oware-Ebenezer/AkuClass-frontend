import { useState, type FormEvent } from 'react';
import { Avatar } from '../../../components/ui/Avatar';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { Input } from '../../../components/ui/Input';
import { useSession } from '../../../context/SessionContext';
import { ApiError } from '../../../services/apiClient';
import { changePassword } from '../../../services/settingsService';
import { SaveNote, SettingsSection } from './SettingsSection';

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
  const { user, schoolName } = useSession();
  return (
    <SettingsSection id="profile" icon="account_circle" title="Profile" description="Your name and role as the school's records hold them.">
      <div className="flex items-center gap-4 rounded-xl bg-warm-100 p-4">
        <Avatar name={user.fullName} src={user.avatarUrl} />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{user.fullName}</p>
          <Badge tone="teal">{ROLE_LABEL[user.role] ?? user.role}</Badge>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ReadOnly label="Full name" value={user.fullName} />
        <ReadOnly label="Role" value={ROLE_LABEL[user.role] ?? user.role} />
        <ReadOnly label="School" value={schoolName} />
      </div>
      <p className="text-xs text-charcoal-muted">To correct your name or role, contact the person who manages accounts for your school.</p>
    </SettingsSection>
  );
}

export function PasswordSection() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mismatch = confirm !== '' && confirm !== next;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!current || !next || mismatch) return;
    setSaving(true); setOk(null); setError(null);
    try {
      await changePassword({ current_password: current, new_password: next });
      setCurrent(''); setNext(''); setConfirm('');
      setOk('Password changed.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change the password. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection id="security" icon="shield_lock" title="Password" description="Change the password you sign in with.">
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Input filled label="Current password" name="current_password" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          <Input filled label="New password" name="new_password" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" value={next} onChange={(e) => setNext(e.target.value)} />
          <Input filled label="Confirm new password" name="confirm_password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} error={mismatch ? 'Does not match the new password.' : undefined} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SaveNote ok={ok} error={error} />
          <Button type="submit" variant="primary" className="ml-auto" disabled={saving || !current || !next || !confirm || mismatch}>
            {saving ? 'Saving…' : 'Change password'}
          </Button>
        </div>
      </form>
    </SettingsSection>
  );
}
