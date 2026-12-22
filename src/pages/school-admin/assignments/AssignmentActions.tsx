import { useState } from 'react';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { hasSubject, useSession } from '../../../context/session';
import { closeAssignment, publishAssignment } from '../../../services/assignmentService';
import type { AssignmentListItem } from '../../../types/assignment';
import { EditAssignmentModal } from './EditAssignmentModal';

export function AssignmentActions({ assignment: a, onChanged }: { assignment: AssignmentListItem; onChanged: () => void }) {
  const session = useSession();
  const [open, setOpen] = useState<'edit' | 'publish' | 'close' | null>(null);
  const close = () => setOpen(null);
  const done = () => { close(); onChanged(); };
  // Set before another teacher took the subject over: read-only (contract §7.6).
  if (!hasSubject(session, a.class.id, a.subject.id)) return null;
  return (
    <>
      <ActionMenu label={`More actions for ${a.title}`} actions={[
        ...(a.status !== 'CLOSED' ? [{ label: 'Edit assignment', icon: 'edit_note', run: () => setOpen('edit') }] : []),
        ...(a.status === 'DRAFT' ? [{ label: 'Publish', icon: 'publish', run: () => setOpen('publish') }] : []),
        ...(a.status === 'PUBLISHED' ? [{ label: 'Close submissions', icon: 'lock_clock', run: () => setOpen('close') }] : []),
      ]} />
      {open === 'edit' && <EditAssignmentModal assignmentId={a.id} onClose={close} onSaved={done} />}
      {open === 'publish' && (
        <ConfirmModal title="Publish this assignment?" confirm="Publish" onClose={close} onConfirm={async () => { await publishAssignment(a.id); done(); }}>
          “{a.title}” becomes visible to {a.class.name} straight away.
        </ConfirmModal>
      )}
      {open === 'close' && (
        <ConfirmModal title="Close submissions?" confirm="Close Submissions" onClose={close} onConfirm={async () => { await closeAssignment(a.id); done(); }}>
          Learners will no longer be able to submit work for “{a.title}”. Marking can continue.
        </ConfirmModal>
      )}
    </>
  );
}
