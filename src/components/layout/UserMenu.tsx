import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/auth';
import { useSession } from '../../context/session';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';

// The account menu in the top bar. Same keys as ThemeMenu.
export function UserMenu() {
  const { user, isTeacher, isSuperAdmin } = useSession();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const roleLabel = isSuperAdmin ? 'Super Admin' : isTeacher ? 'Teacher' : 'School Admin';

  const options = [
    { label: 'Settings', icon: 'settings', run: () => { setOpen(false); navigate(isSuperAdmin ? '/platform/settings' : '/app/settings'); } },
    { label: 'Sign out', icon: 'logout', run: () => void signOut() },
  ];

  useEffect(() => {
    if (!open) return;
    items.current[0]?.focus();
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  const onMenuKey = (e: KeyboardEvent) => {
    const i = items.current.findIndex((el) => el === document.activeElement);
    const move = (to: number) => { e.preventDefault(); items.current[(to + options.length) % options.length]?.focus(); };
    if (e.key === 'ArrowDown') move(i + 1);
    else if (e.key === 'ArrowUp') move(i - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(options.length - 1);
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); button.current?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
        aria-label={`Account: ${user.displayName}`}
        className="flex items-center gap-2 rounded-lg p-1 text-left hover:bg-warm-100 focus-visible:outline-2 focus-visible:outline-teal"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); } }}
      >
        <Avatar name={user.displayName} src={user.avatarUrl} />
        <span className="hidden flex-col leading-tight md:flex">
          <span className="text-xs font-semibold">{user.displayName}</span>
          <span className="text-[11px] text-charcoal-muted">{roleLabel}</span>
        </span>
        <Icon name="expand_more" size={18} className="hidden text-charcoal-muted md:block" />
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-warm-200 bg-surface p-1 shadow-lg">
          <p className="border-b border-warm-200 px-3 py-2 text-xs text-charcoal-muted md:hidden">{user.displayName}</p>
          <div id={menuId} role="menu" aria-label="Account" onKeyDown={onMenuKey}>
            {options.map((o, i) => (
              <button key={o.label} ref={(el) => { items.current[i] = el; }} type="button" role="menuitem" tabIndex={-1} onClick={o.run}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-warm-100 focus:bg-warm-100 focus:outline-none">
                <Icon name={o.icon} size={18} />{o.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
