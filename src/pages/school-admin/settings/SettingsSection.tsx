import type { ReactNode } from 'react';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';

interface Props { id: string; icon: string; title: string; description: string; aside?: ReactNode; children: ReactNode; }

export function SettingsSection({ id, icon, title, description, aside, children }: Props) {
  return (
    <Card id={id} className="flex scroll-mt-24 flex-col gap-5" aria-labelledby={`${id}-title`}>
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
        <div>
          <h2 id={`${id}-title`} className="flex items-center gap-2 text-xl font-semibold"><Icon name={icon} className="text-teal" />{title}</h2>
          <p className="mt-0.5 text-xs text-charcoal-muted">{description}</p>
        </div>
        {aside}
      </div>
      {children}
    </Card>
  );
}

// Inline result of a save: a success note or the backend's error message.
export function SaveNote({ ok, error }: { ok?: string | null; error?: string | null }) {
  if (error) return <p role="alert" className="text-sm text-danger">{error}</p>;
  if (ok) return <p role="status" className="flex items-center gap-1 text-sm text-teal"><Icon name="check_circle" size={16} />{ok}</p>;
  return null;
}
