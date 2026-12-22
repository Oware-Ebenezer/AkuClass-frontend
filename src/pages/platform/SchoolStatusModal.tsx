import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { setSchoolStatus } from '../../services/platformService';
import type { SchoolListItem } from '../../types/platform';

/** Suspends an active school, or opens a suspended one again. Mount only while open. */
export function SchoolStatusModal({ school: s, onClose, onSaved }: { school: SchoolListItem; onClose: () => void; onSaved: () => void }) {
  const suspend = s.status === 'ACTIVE';
  return (
    <ConfirmModal title={suspend ? `Suspend ${s.name}?` : `Make ${s.name} active?`} confirm={suspend ? 'Suspend School' : 'Make Active'} onClose={onClose}
      onConfirm={async () => { await setSchoolStatus(s.id, suspend ? 'SUSPENDED' : 'ACTIVE'); onSaved(); }}>
      {suspend ? 'Everyone in this school is signed out and cannot sign in: admins, teachers and students. All records are kept, and access returns exactly as it was when you make the school active again.'
        : 'Its admins, teachers and students can sign in again, except those whose own account is inactive or suspended.'}
    </ConfirmModal>
  );
}
