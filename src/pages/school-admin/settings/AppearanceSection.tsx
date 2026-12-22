import { Icon } from '../../../components/ui/Icon';
import { setTheme, useTheme, type ThemeChoice } from '../../../hooks/useTheme';
import { SettingsSection } from './SettingsSection';

// Miniature of the app: sidebar, header bar and two content blocks, in the theme's own colours.
function Preview({ dark }: { dark: boolean }) {
  const bg = dark ? 'bg-[#15181d]' : 'bg-[#f4f2f2]';
  const card = dark ? 'bg-[#1f242b]' : 'bg-white';
  const line = dark ? 'bg-[#2e353e]' : 'bg-[#e5e1e1]';
  return (
    <div className={`flex h-full flex-1 gap-1.5 p-2 ${bg}`}>
      <div className="w-1/4 rounded bg-[#215e61]" />
      <div className="flex flex-1 flex-col gap-1.5">
        <div className={`flex h-3 items-center justify-end rounded px-1 ${card}`}><div className="h-1.5 w-3 rounded bg-[#ff9e20]" /></div>
        <div className={`flex flex-1 flex-col gap-1 rounded p-1.5 ${card}`}>
          <div className={`h-1.5 w-full rounded ${line}`} /><div className={`h-1.5 w-3/4 rounded ${line}`} /><div className={`h-1.5 w-1/2 rounded ${line}`} />
        </div>
      </div>
    </div>
  );
}

const OPTIONS: { value: ThemeChoice; label: string; text: string }[] = [
  { value: 'light', label: 'Light', text: 'Light backgrounds with dark text.' },
  { value: 'dark', label: 'Dark', text: 'Dark backgrounds with light text, easier in low light.' },
  { value: 'system', label: 'Match device', text: 'Follows your device’s light or dark setting.' },
];

export function AppearanceSection() {
  const theme = useTheme();
  return (
    <SettingsSection id="appearance" icon="palette" title="Appearance" description="Applies straight away, on this device and browser only. Printouts are always light.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3" role="radiogroup" aria-label="Theme">
        {OPTIONS.map((o) => {
          const on = theme === o.value;
          return (
            <button
              key={o.value} type="button" role="radio" aria-checked={on} aria-label={`${o.label} theme`} onClick={() => setTheme(o.value)}
              className={`flex flex-col gap-3 rounded-xl p-4 text-left transition-shadow focus-visible:outline-2 focus-visible:outline-teal ${on ? 'bg-surface shadow-md ring-2 ring-teal' : 'bg-warm-100 hover:bg-warm-200'}`}
            >
              <span className="flex items-center justify-between font-semibold">
                {o.label}
                <span className={`flex size-5 items-center justify-center rounded-full ${on ? 'bg-teal text-white' : 'bg-warm-200'}`}>{on && <Icon name="check" size={14} />}</span>
              </span>
              <span className="flex h-24 overflow-hidden rounded-lg">
                {o.value === 'system' ? <><Preview dark={false} /><Preview dark /></> : <Preview dark={o.value === 'dark'} />}
              </span>
              <span className="text-xs text-charcoal-muted">{o.text}</span>
            </button>
          );
        })}
      </div>
    </SettingsSection>
  );
}
