import { STATUS_CHANGE } from '../constants/accountStatus';
import type { AccountStatus } from '../types';
import { ConfirmModal } from './ui/ConfirmModal';

interface Props { name: string; next: AccountStatus; note?: string; onConfirm: () => Promise<void>; onClose: () => void; }

export const AccountStatusModal = ({ name, next, note, onConfirm, onClose }: Props) => (
  <ConfirmModal title={STATUS_CHANGE[next].title(name)} confirm={STATUS_CHANGE[next].confirm} onConfirm={onConfirm} onClose={onClose}>
    <p>{STATUS_CHANGE[next].body}</p>
    {note && next !== 'ACTIVE' && <p className="mt-2">{note}</p>}
  </ConfirmModal>
);
