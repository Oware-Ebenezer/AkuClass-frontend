import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { setTheme, useTheme, type ThemeChoice } from '../../hooks/useTheme';
import { Icon } from '../ui/Icon';

const OPTIONS: { value: ThemeChoice; label: string; icon: string }[] = [
  { value: 'light', label: 'Light', icon: 'light_mode' },
  { value: 'dark', label: 'Dark', icon: 'dark_mode' },
  { value: 'system', label: 'Match device', icon: 'brightness_auto' },
];

// Theme switch in the top bar (the same choice as Settings > Appearance). A menu button: Enter,
// Space or ArrowDown opens it on the current choice, arrows move, Escape closes and returns focus.
export function ThemeMenu() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();
  const current = OPTIONS.find((o) => o.value === theme) ?? OPTIONS[2];

  useEffect(() => {
    if (!open) return;
    items.current[OPTIONS.findIndex((o) => o.value === theme)]?.focus();
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open, theme]);

  const close = () => { setOpen(false); button.current?.focus(); };
  const choose = (value: ThemeChoice) => { setTheme(value); close(); };

  const onMenuKey = (e: KeyboardEvent) => {
    const i = items.current.findIndex((el) => el === document.activeElement);
    const move = (to: number) => { e.preventDefault(); items.current[(to + OPTIONS.length) % OPTIONS.length]?.focus(); };
    if (e.key === 'ArrowDown') move(i + 1);
    else if (e.key === 'ArrowUp') move(i - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(OPTIONS.length - 1);
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div ref={wrap} className="relative">
      <button
        ref={button} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
        aria-label={`Theme: ${current.label}`} title={`Theme: ${current.label}`}
        className="rounded-lg p-1 text-charcoal-muted hover:text-charcoal focus-visible:outline-2 focus-visible:outline-teal"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); } }}
      >
        <Icon name={current.icon} size={24} />
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label="Theme" onKeyDown={onMenuKey}
          className="absolute right-0 z-40 mt-2 w-44 rounded-xl border border-warm-200 bg-surface p-1 shadow-lg">
          {OPTIONS.map((o, i) => (
            <button
              key={o.value} ref={(el) => { items.current[i] = el; }} type="button" role="menuitemradio" aria-checked={theme === o.value} tabIndex={-1}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm focus:bg-warm-100 focus:outline-none ${theme === o.value ? 'font-semibold text-teal' : 'text-charcoal hover:bg-warm-100'}`}
              onClick={() => choose(o.value)}
            >
              <Icon name={o.icon} size={18} />
              <span className="flex-1">{o.label}</span>
              {theme === o.value && <Icon name="check" size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
