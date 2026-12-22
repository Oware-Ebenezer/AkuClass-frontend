import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from './Button';
import { Icon } from './Icon';

export interface MenuAction { label: string; icon: string; run: () => void; danger?: boolean; }
interface Props { label: string; actions: MenuAction[]; trigger?: 'row' | 'icon' | 'button'; }

const WIDTH = 208;

/** "More actions" for one record. The menu is fixed to the window, so a scrolling table does not cut it off. */
export function ActionMenu({ label, actions, trigger = 'row' }: Props) {
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const open = at !== null;

  useEffect(() => {
    if (!open) return;
    items.current[0]?.focus({ preventScroll: true });
    const close = () => setAt(null);
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) close(); };
    document.addEventListener('pointerdown', away);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', away);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  if (!actions.length) return null;

  const show = () => {
    const r = wrap.current!.getBoundingClientRect();
    const height = actions.length * 36 + 10;
    const above = r.bottom + 4 + height > window.innerHeight && r.top > height;
    setAt({ left: Math.max(8, Math.min(r.right, window.innerWidth - 8) - WIDTH), top: above ? r.top - height - 4 : r.bottom + 4 });
  };
  // Focus goes back first, so that a dialog opened by the action returns it here when it closes.
  const close = () => { wrap.current?.querySelector('button')?.focus(); setAt(null); };

  const onKey = (e: KeyboardEvent) => {
    const i = items.current.findIndex((el) => el === document.activeElement);
    const move = (to: number) => { e.preventDefault(); items.current[(to + actions.length) % actions.length]?.focus(); };
    if (e.key === 'ArrowDown') move(i + 1);
    else if (e.key === 'ArrowUp') move(i - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(actions.length - 1);
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') setAt(null);
  };
  const props = {
    'aria-label': trigger === 'button' ? undefined : label, 'aria-haspopup': 'menu' as const, 'aria-expanded': open, 'aria-controls': open ? menuId : undefined,
    onClick: () => (open ? setAt(null) : show()),
  };

  return (
    <div ref={wrap} className="inline-flex">
      {trigger === 'row' && <button type="button" {...props} className="rounded p-1 text-charcoal-muted hover:bg-warm-100 hover:text-charcoal focus-visible:outline-2 focus-visible:outline-teal"><Icon name="more_vert" size={18} /></button>}
      {trigger === 'icon' && <Button variant="icon" {...props}><Icon name="more_vert" /></Button>}
      {trigger === 'button' && <Button variant="surface" {...props}>More Actions<Icon name="expand_more" size={18} className="text-charcoal-muted" /></Button>}
      {at && (
        <div id={menuId} role="menu" aria-label={label} onKeyDown={onKey} style={{ ...at, width: WIDTH }}
          className="fixed z-50 rounded-xl border border-warm-200 bg-surface p-1 text-left shadow-lg">
          {actions.map((a, i) => (
            <button key={a.label} ref={(el) => { items.current[i] = el; }} type="button" role="menuitem" tabIndex={-1} onClick={() => { close(); a.run(); }}
              className={`flex h-9 w-full items-center gap-2 rounded-lg px-3 text-sm font-normal whitespace-nowrap hover:bg-warm-100 focus:bg-warm-100 focus:outline-none ${a.danger ? 'text-danger' : 'text-charcoal'}`}>
              <Icon name={a.icon} size={18} />{a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
