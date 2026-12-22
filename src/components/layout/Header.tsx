import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '../../context/session';
import { Icon } from '../ui/Icon';
import { useUnreadCount } from '../../hooks/useUnreadCount';
import { ThemeMenu } from './ThemeMenu';
import { UserMenu } from './UserMenu';

function Bell() {
  const unread = useUnreadCount();
  return (
    <Link to="/app/notifications" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} className="relative rounded-lg p-1 text-charcoal-muted hover:text-charcoal">
      <Icon name="notifications" size={24} />
      {unread > 0 && <span className="absolute top-1 right-1 size-2 rounded-full bg-orange" />}
    </Link>
  );
}

export function Header({ onMenu }: { onMenu: () => void }) {
  const { schoolName, period, isTeacher, isSuperAdmin } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  // Kept out of the address, because it is a student's name.
  const find = (e: FormEvent) => { e.preventDefault(); if (name.trim()) { void navigate('/app/students', { state: { find: name.trim() } }); setName(''); } };

  return (
    <header className="fixed top-0 right-0 left-0 z-30 flex h-16 items-center justify-between gap-4 bg-surface px-4 shadow-sm md:px-8 lg:left-64">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" aria-label="Open navigation" className="rounded-lg p-1 text-charcoal-muted lg:hidden" onClick={onMenu}>
          <Icon name="menu" size={24} />
        </button>
        <div className="flex min-w-0 items-center gap-1 rounded-lg bg-warm-100 px-3 py-1 text-xs font-semibold">
          <Icon name="apartment" size={20} className="text-teal" />
          <span className="truncate">{isSuperAdmin ? 'All schools' : schoolName}</span>
        </div>
        {period && <div className="hidden items-center gap-1 rounded-lg bg-teal-pale px-3 py-1 text-xs font-semibold whitespace-nowrap text-teal-dark xl:flex">
          <Icon name="calendar_today" size={18} />
          <span>{period}</span>
        </div>}
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {!isTeacher && !isSuperAdmin && <form role="search" onSubmit={find} className="relative hidden items-center md:flex">
          <Icon name="search" className="absolute left-2 text-charcoal-muted" />
          <input
            type="search"
            aria-label="Find a student" placeholder="Find a student..." value={name} onChange={(e) => setName(e.target.value)}
            className="h-10 w-56 rounded-lg bg-warm-100 pr-3 pl-9 text-xs placeholder:text-charcoal-muted focus:bg-surface focus:outline-2 focus:outline-teal"
          />
        </form>}
        <ThemeMenu />
        {!isSuperAdmin && <Bell />}
        <UserMenu />
      </div>
    </header>
  );
}
