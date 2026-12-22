import { useState } from 'react';
import { AccountStatusModal } from '../../../components/AccountStatusModal';
import { SignInDetailsModal } from '../../../components/SignInDetailsModal';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { statusActions } from '../../../constants/accountStatus';
import { useSession } from '../../../context/session';
import { resetStudentPassword, setStudentStatus } from '../../../services/studentService';
import type { AccountStatus, SignInAccount } from '../../../types';
import type { Student } from '../../../types/student';
import { EditStudentDrawer } from './EditStudentDrawer';
import { PlaceStudentModal } from './PlaceStudentModal';

interface Props { student: Student; onChanged: () => void; trigger?: 'row' | 'button'; }

export function StudentActions({ student: s, onChanged, trigger = 'row' }: Props) {
  const { divisions, managesSchool, year } = useSession();
  const [open, setOpen] = useState<'edit' | 'reset' | 'place' | null>(null);
  const [next, setNext] = useState<AccountStatus | null>(null);
  const [account, setAccount] = useState<SignInAccount | null>(null);
  // A student who moved on to the other division is read-only here (contract §7.5).
  if (!divisions.includes(s.division) && !managesSchool) return null;
  return (
    <>
      <ActionMenu label={`More actions for ${s.display_name}`} trigger={trigger} actions={[
        ...(trigger === 'row' ? [{ label: 'Edit student', icon: 'edit', run: () => setOpen('edit') }] : []),
        ...(s.class_id === null && year ? [{ label: 'Place in a class', icon: 'meeting_room', run: () => setOpen('place') }] : []),
        ...(s.status === 'ACTIVE' ? [{ label: 'Reset password', icon: 'key', run: () => setOpen('reset') }] : []),
        ...statusActions(s.status, setNext),
      ]} />
      {open === 'edit' && <EditStudentDrawer studentId={s.id} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); onChanged(); }} />}
      {open === 'place' && <PlaceStudentModal student={s} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); onChanged(); }} />}
      {open === 'reset' && (
        <ConfirmModal title={`Reset ${s.display_name}'s password?`} confirm="Reset Password" onClose={() => setOpen(null)}
          onConfirm={async () => { setAccount(await resetStudentPassword(s.id)); setOpen(null); }}>
          The current password stops working and the student is signed out on every device. You get a new temporary password to pass on.
        </ConfirmModal>
      )}
      {account && (
        <SignInDetailsModal title="New temporary password" note={`Share these sign-in details with ${s.display_name} or their guardian. The student must choose a new password at the next sign-in.`}
          account={account} slipTitle="Student Sign-in Slip" name={s.display_name} facts={[['Student', s.display_name], ['Admission No.', s.admission_number], ['Class', s.class_name ?? 'Not placed yet']]} onClose={() => setAccount(null)} />
      )}
      {next && <AccountStatusModal name={s.display_name} next={next} onClose={() => setNext(null)} onConfirm={async () => { await setStudentStatus(s.id, next); setNext(null); onChanged(); }} />}
    </>
  );
}
