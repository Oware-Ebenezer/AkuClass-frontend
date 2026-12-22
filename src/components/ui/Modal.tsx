import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';

interface ModalProps { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode;
  /** Asked before closing, for example to keep typed details. */
  canClose?: () => boolean; }

export const Modal = ({ open, title, onClose, children, footer, canClose }: ModalProps) => {
  const ref = useRef<HTMLDialogElement>(null);

  // Closing before the element is removed gives focus back to whatever opened the modal,
  // also when the parent unmounts it instead of passing open={false}.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, [open]);

  const close = () => { if (!canClose || canClose()) onClose(); };

  return (
    <dialog ref={ref}
      onCancel={(e) => { if (canClose) { e.preventDefault(); close(); } }}
      // Browsers may close a dialog on a repeated Escape without asking: ask here, or put it back.
      onClose={() => { const el = ref.current; if (el && !el.open) { if (!canClose || canClose()) onClose(); else el.showModal(); } }}
      onClick={(e) => e.target === ref.current && close()}
      className="m-auto text-left whitespace-normal w-full max-w-lg rounded-xl bg-surface p-0 shadow-xl backdrop:bg-black/50">
      <div className="flex items-center justify-between border-b border-warm-200 px-6 py-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button variant="icon" aria-label="Close" className="shadow-none" onClick={close}><Icon name="close" /></Button>
      </div>
      <div className="px-6 py-4">{children}</div>
      {footer && <div className="flex justify-end gap-2 border-t border-warm-200 px-6 py-4">{footer}</div>}
    </dialog>
  );
}
