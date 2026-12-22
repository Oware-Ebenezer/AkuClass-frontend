import { useState } from 'react';
import { AccountStatusModal } from '../../../components/AccountStatusModal';
import { SignInDetailsModal } from '../../../components/SignInDetailsModal';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { statusActions } from '../../../constants/accountStatus';
import { useSession } from '../../../context/session';
import { resetTeacherPassword, setTeacherStatus } from '../../../services/teacherService';
import type { AccountStatus, SignInAccount } from '../../../types';
import type { Teacher } from '../../../types/teacher';
import { TeacherFormModal } from './TeacherFormModal';

interface Props { teacher: Omit<Teacher, 'classes'> & { classes: { name: string }[] }; onChanged: () => void; trigger?: 'row' | 'icon'; }

export function TeacherActions({ teacher: t, onChanged, trigger = 'row' }: Props) {
  const { managesSchool } = useSession();
  const [editing, setEditing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [account, setAccount] = useState<SignInAccount | null>(null);
  const [next, setNext] = useState<AccountStatus | null>(null);
  // One division's head may not change a teacher who also teaches in the other (contract §7.5).
  if (t.level === 'BOTH' && !managesSchool) return null;
  const teaching = t.classes.length ? `They still teach ${t.classes.map((c) => c.name).join(', ')}. Choose other teachers on those classes' pages.` : undefined;
  return (
    <>
      <ActionMenu label={`More actions for ${t.display_name}`} trigger={trigger} actions={[
        ...(trigger === 'row' ? [{ label: 'Edit teacher', icon: 'edit', run: () => setEditing(true) }] : []),
        ...(t.status === 'ACTIVE' ? [{ label: 'Reset password', icon: 'key', run: () => setResetting(true) }] : []),
        ...statusActions(t.status, setNext),
      ]} />
      {editing && <TeacherFormModal teacher={t} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); onChanged(); }} />}
      {resetting && (
        <ConfirmModal title={`Reset ${t.display_name}'s password?`} confirm="Reset Password" onClose={() => setResetting(false)}
          onConfirm={async () => { setAccount(await resetTeacherPassword(t.id)); setResetting(false); }}>
          The current password stops working and the teacher is signed out on every device. You get a new temporary password to pass on.
        </ConfirmModal>
      )}
      {account && (
        <SignInDetailsModal title="New temporary password" note={`Share these sign-in details with ${t.display_name}. They must choose a new password at the next sign-in.`}
          account={account} slipTitle="Teacher Sign-in Slip" name={t.display_name} facts={[['Teacher', t.display_name], ['Staff No.', t.staff_number]]} onClose={() => setAccount(null)} />
      )}
      {next && <AccountStatusModal name={t.display_name} next={next} note={teaching} onClose={() => setNext(null)} onConfirm={async () => { await setTeacherStatus(t.id, next); setNext(null); onChanged(); }} />}
    </>
  );
}
