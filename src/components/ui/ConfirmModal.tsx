import type { ReactNode } from 'react';
import { useSave } from '../../hooks/useSave';
import { Button } from './Button';
import { Modal } from './Modal';

interface Props { title: string; children: ReactNode; confirm: string; /** While there is nothing to confirm yet. */ disabled?: boolean; onConfirm: () => Promise<void>; onClose: () => void; }

/** Asks before a change takes effect, and stays open with the reason when it is refused. Mount only while open. */
export function ConfirmModal({ title, children, confirm, disabled, onConfirm, onClose }: Props) {
  const { saving, error, save } = useSave();
  return (
    <Modal open onClose={onClose} title={title}
      footer={<><Button onClick={onClose} disabled={saving}>Cancel</Button><Button variant="primary" disabled={saving || disabled} onClick={() => save(onConfirm)}>{saving ? 'Saving…' : confirm}</Button></>}>
      <div className="text-sm text-charcoal-lighter">{children}</div>
      {error && <p role="alert" className="mt-3 text-xs text-danger">{error}</p>}
    </Modal>
  );
}
