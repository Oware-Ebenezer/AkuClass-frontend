import type { ReactNode } from 'react';
import { Icon } from './Icon';

/** Says why a record can be read but not changed here (contract §7.5). */
export const ReadOnlyNote = ({ children }: { children: ReactNode }) => (
  <p className="flex items-start gap-2 rounded-lg bg-warm-100 p-3 text-xs text-charcoal-lighter">
    <Icon name="lock" size={16} className="shrink-0 text-charcoal-muted" /><span>{children}</span>
  </p>
);
