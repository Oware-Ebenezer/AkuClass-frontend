import { useSyncExternalStore } from 'react';

// Appearance is a per-browser choice: the contract has no user-preferences endpoint, so it is kept
// in localStorage. index.html applies it before first paint with the same key and rules.
export type ThemeChoice = 'light' | 'dark' | 'system';
export const THEME_KEY = 'akuclass.theme';

const media = () => window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

function apply(choice: ThemeChoice) {
  const dark = choice === 'dark' || (choice === 'system' && media().matches);
  if (dark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
}

export function setTheme(choice: ThemeChoice) {
  try {
    if (choice === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch { /* storage blocked: the choice lasts for this page only */ }
  apply(choice);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // "System" follows the device when it switches between light and dark.
  const onSystemChange = () => { if (read() === 'system') apply('system'); listener(); };
  const mq = media();
  mq.addEventListener('change', onSystemChange);
  return () => { listeners.delete(listener); mq.removeEventListener('change', onSystemChange); };
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(subscribe, read, () => 'system');
}
