import { useState, type ComponentProps } from 'react';
import { SignInDetails } from './SignInDetails';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

type Props = Omit<ComponentProps<typeof SignInDetails>, 'onKept'> & { title: string; note: string; onClose: () => void };

/** Shows a new temporary password once, and asks before closing if it was not copied or printed. */
export function SignInDetailsModal({ title, note, onClose, ...details }: Props) {
  const [kept, setKept] = useState(false);
  const canClose = () => kept || window.confirm('The temporary password will not be shown again. Close without copying or printing it?');
  return (
    <Modal open title={title} onClose={onClose} canClose={canClose} footer={<Button variant="primary" onClick={() => { if (canClose()) onClose(); }}>Done</Button>}>
      <p className="mb-4 text-sm text-charcoal-lighter">{note}</p>
      <SignInDetails {...details} onKept={() => setKept(true)} />
    </Modal>
  );
}
