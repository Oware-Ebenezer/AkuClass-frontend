import { useEffect, type ReactNode } from 'react';
import { ThemeMenu } from '../../components/layout/ThemeMenu';

type Tone = 'faint' | 'soft' | 'light' | 'orange' | 'gap';
const TONES: Record<Tone, string> = {
  faint: 'bg-white/5', soft: 'bg-white/10', light: 'bg-white/20', orange: 'bg-orange', gap: '',
};
// Five school days, drawn as timetable columns: [height, tone].
const WEEK: [number, Tone][][] = [
  [[2, 'soft'], [1, 'light'], [3, 'faint'], [1, 'gap'], [2, 'soft'], [2, 'faint']],
  [[2, 'faint'], [3, 'soft'], [1, 'orange'], [1, 'gap'], [2, 'faint'], [2, 'light']],
  [[3, 'light'], [1, 'soft'], [2, 'faint'], [1, 'gap'], [1, 'soft'], [3, 'soft']],
  [[1, 'soft'], [2, 'faint'], [3, 'soft'], [1, 'gap'], [2, 'orange'], [2, 'faint']],
  [[2, 'faint'], [2, 'light'], [2, 'soft'], [1, 'gap'], [3, 'faint'], [1, 'soft']],
];

interface Props { title: string; description: string; children: ReactNode; }

/** The signed-out pages: form on the left, brand panel on the right (large screens only). */
export function AuthLayout({ title, description, children }: Props) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} · AkuClass`;
    return () => { document.title = before; };
  }, [title]);

  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      <div className="relative flex flex-col justify-center px-6 py-20">
        <div className="absolute top-4 right-4 lg:right-auto lg:left-4 lg:[&_[role=menu]]:right-auto lg:[&_[role=menu]]:left-0"><ThemeMenu /></div>
        <main className="mx-auto w-full max-w-[380px]">
          <div className="mb-8 text-center">
            <p className="mb-6 text-[28px] leading-9 font-bold tracking-tight text-teal">AkuClass</p>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-charcoal-muted">{description}</p>
          </div>
          {children}
        </main>
      </div>
      <div className="hidden p-4 lg:block">
        <div className="sticky top-4 flex h-[calc(100vh-2rem)] flex-col gap-10 overflow-hidden rounded-3xl bg-teal p-10">
          <div aria-hidden className="grid min-h-0 flex-1 grid-cols-5 gap-3">
            {WEEK.map((day, d) => (
              <div key={d} className="flex flex-col gap-3">
                {day.map(([height, tone], i) => <div key={i} style={{ flexGrow: height, flexBasis: 0 }} className={`rounded-xl ${TONES[tone]}`} />)}
              </div>
            ))}
          </div>
          <p className="text-2xl font-semibold text-white">School management for JHS and SHS</p>
        </div>
      </div>
    </div>
  );
}

export function Notice({ tone, children }: { tone: 'info' | 'error'; children: ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'}
      className={`mb-5 rounded-lg px-4 py-3 text-sm ${tone === 'error' ? 'bg-danger-pale text-danger' : 'bg-teal-pale text-teal-dark'}`}>
      {children}
    </div>
  );
}
