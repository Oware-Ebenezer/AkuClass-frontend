import type { ReactNode } from 'react';
import { Card } from './Card';

// Placeholders shaped like the content that is loading. Each one announces itself once to screen
// readers through `label`; the shapes themselves are hidden from them. The pulse stops for
// people who ask their device for reduced motion.

export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`block rounded-md bg-warm-200 motion-safe:animate-pulse ${className}`} />;
}

function Busy({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" aria-busy className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
// Varied widths so rows read as text, not a grid of identical bars.
const WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6', 'w-2/5'];

// For a list inside a borderless table card: header row, then rows with an avatar-like first cell.
export function TableSkeleton({ label, rows = 8, columns = 5, avatar = true }: { label: string; rows?: number; columns?: number; avatar?: boolean }) {
  return (
    <Busy label={label}>
      <div className="flex gap-4 border-b border-warm-200 bg-warm-50 px-6 py-3">
        {range(columns).map((c) => <Skeleton key={c} className="h-3 flex-1" />)}
      </div>
      {range(rows).map((r) => (
        <div key={r} className="flex items-center gap-4 border-b border-warm-200 px-6 py-3 last:border-b-0">
          {range(columns).map((c) => (
            <div key={c} className="flex flex-1 items-center gap-2">
              {c === 0 && avatar && <Skeleton className="size-8 shrink-0 rounded-full" />}
              <Skeleton className={`h-3 ${WIDTHS[(r + c) % WIDTHS.length]}`} />
            </div>
          ))}
        </div>
      ))}
    </Busy>
  );
}

// Lines of text, for a panel or card body.
export function TextSkeleton({ label, lines = 4, className = '' }: { label: string; lines?: number; className?: string }) {
  return (
    <Busy label={label} className={`flex flex-col gap-3 ${className}`}>
      <Skeleton className="h-5 w-1/2" />
      {range(lines).map((i) => <Skeleton key={i} className={`h-3 ${WIDTHS[i % WIDTHS.length]}`} />)}
    </Busy>
  );
}

// Stacked cards with an icon square, for feeds such as notifications.
export function FeedSkeleton({ label, items = 5 }: { label: string; items?: number }) {
  return (
    <Busy label={label} className="flex flex-col gap-3">
      {range(items).map((i) => (
        <Card key={i} className="flex gap-4 p-4">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className={`h-4 ${WIDTHS[i % WIDTHS.length]}`} />
            <Skeleton className="h-3 w-full" />
          </div>
        </Card>
      ))}
    </Busy>
  );
}

// A profile or detail page: a hero card, then a wide and a narrow column of cards.
export function DetailSkeleton({ label }: { label: string }) {
  return (
    <Busy label={label} className="flex flex-col gap-6">
      <Card className="flex items-center gap-5">
        <Skeleton className="size-20 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-3"><Skeleton className="h-6 w-1/3" /><Skeleton className="h-3 w-1/2" /><Skeleton className="h-3 w-1/4" /></div>
      </Card>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {range(2).map((i) => <Card key={i} className="flex flex-col gap-3"><Skeleton className="h-5 w-1/3" />{range(4).map((l) => <Skeleton key={l} className={`h-3 ${WIDTHS[l]}`} />)}</Card>)}
        </div>
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card className="flex flex-col gap-3"><Skeleton className="h-5 w-1/2" /><Skeleton className="h-24 w-full" /></Card>
        </div>
      </div>
    </Busy>
  );
}

// Row of stat tiles.
export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {range(count).map((i) => <Card key={i} className="flex flex-col gap-3 p-4"><Skeleton className="h-3 w-1/2" /><Skeleton className="h-8 w-1/3" /></Card>)}
    </div>
  );
}

// Dashboard: quick actions, stat tiles, and the two-column body.
export function DashboardSkeleton() {
  return (
    <Busy label="Loading dashboard…" className="flex flex-col gap-6">
      <Card className="flex flex-wrap gap-3 p-4">{range(5).map((i) => <Skeleton key={i} className="h-10 w-36" />)}</Card>
      <StatsSkeleton />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-8">
          <Card className="flex flex-col gap-4"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-40 w-full" /></Card>
          <Card className="flex flex-col gap-3"><Skeleton className="h-5 w-1/4" />{range(3).map((i) => <Skeleton key={i} className="h-12 w-full" />)}</Card>
        </div>
        <div className="flex flex-col gap-6 lg:col-span-4">
          {range(2).map((i) => <Card key={i} className="flex flex-col gap-3"><Skeleton className="h-5 w-1/2" />{range(3).map((l) => <Skeleton key={l} className="h-10 w-full" />)}</Card>)}
        </div>
      </div>
    </Busy>
  );
}

// Weekly timetable: days down the side, periods across.
export function GridSkeleton({ label, rows = 5, columns = 8 }: { label: string; rows?: number; columns?: number }) {
  return (
    <Busy label={label} className="overflow-hidden p-4">
      <div className="grid gap-2" style={{ gridTemplateColumns: `5rem repeat(${columns}, minmax(0, 1fr))` }}>
        <span />
        {range(columns).map((c) => <Skeleton key={c} className="h-8" />)}
        {range(rows).flatMap((r) => [<Skeleton key={`d${r}`} className="h-16" />, ...range(columns).map((c) => <Skeleton key={`${r}-${c}`} className="h-16" />)])}
      </div>
    </Busy>
  );
}
