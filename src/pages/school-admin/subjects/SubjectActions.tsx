import { useState } from 'react';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { useSession } from '../../../context/session';
import { updateSubject } from '../../../services/subjectService';
import type { SubjectListItem } from '../../../types/subject';
import { SubjectFormModal } from './SubjectFormModal';

export function SubjectActions({ subject: s, onChanged }: { subject: SubjectListItem; onChanged: () => void }) {
  const { managesSchool } = useSession();
  const [open, setOpen] = useState<'edit' | 'status' | null>(null);
  const close = () => setOpen(null);
  const done = () => { close(); onChanged(); };
  const active = s.status === 'ACTIVE';
  // A subject both divisions share is changed only by an admin of both (contract §7.5).
  if (s.level === 'BOTH' && !managesSchool) return null;
  return (
    <>
      <ActionMenu label={`More actions for ${s.name}`} actions={[
        { label: 'Edit subject', icon: 'edit', run: () => setOpen('edit') },
        active ? { label: 'Make inactive', icon: 'block', danger: true, run: () => setOpen('status') } : { label: 'Make active', icon: 'check_circle', run: () => setOpen('status') },
      ]} />
      {open === 'edit' && <SubjectFormModal subject={s} onClose={close} onSaved={done} />}
      {open === 'status' && (
        <ConfirmModal title={active ? `Make ${s.name} inactive?` : `Make ${s.name} active?`} confirm={active ? 'Make Inactive' : 'Make Active'} onClose={close}
          onConfirm={async () => { await updateSubject(s.id, { status: active ? 'INACTIVE' : 'ACTIVE' }); done(); }}>
          {active ? 'It can no longer be assigned to a class. Classes that already take it keep it, with their results and assignments.' : 'It can be assigned to classes again.'}
        </ConfirmModal>
      )}
    </>
  );
}
