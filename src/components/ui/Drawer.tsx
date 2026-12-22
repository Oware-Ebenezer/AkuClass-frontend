import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';

interface Props { title: string; busy?: boolean; /** Asked before closing, to keep typed details. */ mayClose: () => boolean; onClose: () => void; children: ReactNode; }

/** A long form at the side of the screen. A modal <dialog> keeps focus inside. Mount only while open. */
export function Drawer({ title, busy, mayClose, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Closing before unmount gives focus back to the button that opened the drawer.
  useLayoutEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  const close = () => { if (mayClose()) onClose(); };
  return (
    <dialog ref={dialog} aria-labelledby="drawer-title"
      onCancel={(e) => { e.preventDefault(); close(); }}
      // Browsers may close a dialog on a repeated Escape without asking: ask here, or put it back.
      onClose={() => { const el = dialog.current; if (el && !el.open) { if (mayClose()) onClose(); else el.showModal(); } }}
      className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-full bg-surface p-0 text-left whitespace-normal text-charcoal shadow-2xl backdrop:bg-black/50 md:w-[640px]">
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-warm-200 px-6 py-4">
          <h2 id="drawer-title" className="text-xl font-bold">{title}</h2>
          <Button variant="icon" aria-label="Close" className="shadow-none" onClick={close} disabled={busy}><Icon name="close" /></Button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
