import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from '../../context/SessionContext';
import { usePrintJob } from '../../hooks/usePrintJob';
import { formatDate } from '../../utils/format';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';

/*
 * Printouts are separate documents, not the screen page: each Print button renders one of
 * these outside the app (a portal on <body>), and print CSS in index.css prints only it.
 * Tables here are built for paper: no avatars, badges or controls, every row included.
 */

interface PrintDocumentProps { title: string; subtitle?: string; landscape?: boolean; children: ReactNode; }

export function PrintDocument({ title, subtitle, landscape, children }: PrintDocumentProps) {
  const { schoolName, academicYear, termName } = useSession();
  return createPortal(
    <div className={`print-document text-[11px] text-black ${landscape ? 'print-landscape' : ''}`}>
      <div className="mb-4 flex items-end justify-between gap-4 border-b-2 border-black pb-2">
        <div>
          <div className="text-[10px] font-semibold tracking-wider uppercase">{schoolName}</div>
          <div className="text-lg font-bold">{title}</div>
          {subtitle && <div className="text-xs">{subtitle}</div>}
        </div>
        <div className="text-right text-[10px]">
          <div>{academicYear} · {termName}</div>
          <div>Printed {formatDate(new Date().toISOString(), { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
      </div>
      {children}
    </div>,
    document.body,
  );
}

/** A titled block; `newPage` starts it on a fresh sheet (e.g. one class roster per page). */
export function PrintSection({ title, newPage, children }: { title?: string; newPage?: boolean; children: ReactNode }) {
  return (
    <section className={`mb-5 ${newPage ? 'break-before-page' : ''}`}>
      {title && <h2 className="mb-1.5 text-[13px] font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function PrintTable({ headers, rows, empty = 'Nothing to show.' }: { headers: string[]; rows: ReactNode[][]; empty?: string }) {
  if (rows.length === 0) return <p className="italic">{empty}</p>;
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr>{headers.map((h) => <th key={h} className="border border-black/40 bg-black/5 px-2 py-1 text-left font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((cells, i) => (
          <tr key={i} className="break-inside-avoid">
            {cells.map((c, j) => <td key={j} className="border border-black/40 px-2 py-1 align-top">{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Label/value pairs in two columns, for record headers. */
export function PrintFacts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-1">
      {items.map(([label, value]) => (
        <div key={label} className="flex gap-2">
          <dt className="w-32 shrink-0 font-semibold">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface PrintButtonProps<T> {
  label: string;
  /** Show only the icon (the label becomes its accessible name). */
  iconOnly?: boolean;
  disabled?: boolean;
  load: () => Promise<T>;
  render: (data: T) => ReactNode;
}

export function PrintButton<T>({ label, iconOnly, disabled, load, render }: PrintButtonProps<T>) {
  const job = usePrintJob<T>();
  return (
    <>
      {iconOnly ? (
        <Button variant="icon" aria-label={label} title={label} disabled={disabled || job.preparing} onClick={() => job.start(load)}><Icon name="print" /></Button>
      ) : (
        <Button variant="surface" disabled={disabled || job.preparing} onClick={() => job.start(load)}>
          <Icon name="print" size={18} className="text-charcoal-muted" />{job.preparing ? 'Preparing…' : label}
        </Button>
      )}
      {job.error && <span role="alert" className="text-xs text-danger">{job.error}</span>}
      {job.data !== null && render(job.data)}
    </>
  );
}
