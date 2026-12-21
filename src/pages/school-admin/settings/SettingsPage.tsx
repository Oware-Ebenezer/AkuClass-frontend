import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { PageContainer } from '../../../components/layout/PageContainer';
import { Card } from '../../../components/ui/Card';
import { Icon } from '../../../components/ui/Icon';
import { useSession } from '../../../context/SessionContext';
import { PasswordSection, ProfileSection } from './AccountSections';
import { AppearanceSection } from './AppearanceSection';
import { BellScheduleSection } from './BellScheduleSection';
import { GradingSection } from './GradingSection';

const MENU = [
  { group: 'Your account', items: [
    { id: 'profile', icon: 'person', label: 'Profile' },
    { id: 'security', icon: 'security', label: 'Password' },
    { id: 'appearance', icon: 'palette', label: 'Appearance' },
  ] },
  { group: 'School', items: [
    { id: 'grading', icon: 'calculate', label: 'Grading' },
    { id: 'bell-schedule', icon: 'schedule', label: 'Bell schedule' },
  ] },
];

export default function SettingsPage() {
  const { hash } = useLocation();
  const { schoolName, academicYear, termName } = useSession();

  // Other screens link to a section, e.g. /app/settings#bell-schedule. Sections that load data
  // render after a short delay, so wait a frame before scrolling.
  useEffect(() => {
    if (!hash) return;
    const id = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(id);
  }, [hash]);

  return (
    <PageContainer title="Settings" description={`Your account, and how ${schoolName} grades and runs its school day.`}>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-3">
          <Card className="p-4">
            <nav aria-label="Settings" className="flex flex-col gap-1">
              {MENU.map((g) => (
                <div key={g.group} className="flex flex-col gap-1 [&+&]:mt-3 [&+&]:border-t [&+&]:border-warm-200 [&+&]:pt-3">
                  <span className="px-2 pb-1 text-[11px] font-bold tracking-wider text-charcoal-muted uppercase">{g.group}</span>
                  {g.items.map((i) => (
                    <a key={i.id} href={`#${i.id}`} aria-current={hash === `#${i.id}` ? 'location' : undefined}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${hash === `#${i.id}` ? 'bg-teal text-white' : 'text-charcoal-lighter hover:bg-warm-100 hover:text-charcoal'}`}>
                      <Icon name={i.icon} size={18} />{i.label}
                    </a>
                  ))}
                </div>
              ))}
            </nav>
          </Card>
          <Card className="flex flex-col gap-1 bg-warm-50 p-4 text-xs">
            <span className="font-semibold text-charcoal">{schoolName}</span>
            <span className="text-charcoal-muted">{academicYear} · {termName}</span>
          </Card>
        </div>
        <div className="flex flex-col gap-6 lg:col-span-9">
          <ProfileSection />
          <PasswordSection />
          <AppearanceSection />
          <GradingSection />
          <BellScheduleSection />
        </div>
      </div>
    </PageContainer>
  );
}
