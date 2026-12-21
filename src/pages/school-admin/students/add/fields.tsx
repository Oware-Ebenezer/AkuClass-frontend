import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { controlClass, described } from './fieldProps';

// Form controls for the Add Student drawer: label with required/optional marker, hint and error, wired for screen readers.

interface FieldProps { id: string; label: string; required?: boolean; hint?: ReactNode; error?: string; className?: string; aside?: ReactNode; children: ReactNode; }

export function Field({ id, label, required, hint, error, className = '', aside, children }: FieldProps) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-semibold text-charcoal">
          {label}{' '}
          {required ? <span className="text-danger" aria-hidden="true">*</span> : <span className="font-normal text-charcoal-muted">(Optional)</span>}
        </label>
        {aside}
      </div>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-xs text-charcoal-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

type TextProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & { error?: string; hint?: boolean; onValue: (v: string) => void };

export function TextInput({ id = '', error, hint, required, onValue, className = '', ...rest }: TextProps) {
  return <input {...described(id, error, hint, required)} onChange={(e) => onValue(e.target.value)} className={`h-10 px-3 ${controlClass(error)} ${className}`} {...rest} />;
}

/** Local number after a fixed +233 prefix. */
export function PhoneInput({ id = '', error, hint, required, onValue, ...rest }: TextProps) {
  return (
    <div className={`flex h-10 overflow-hidden rounded-lg border bg-warm-100 focus-within:bg-surface focus-within:outline-2 focus-within:outline-teal ${error ? 'border-danger' : 'border-warm-200'}`}>
      <span className="flex items-center border-r border-warm-200 bg-warm-200/60 px-3 text-xs font-semibold text-charcoal-muted" aria-hidden="true">+233</span>
      <input type="tel" inputMode="tel" autoComplete="off" {...described(id, error, hint, required)} onChange={(e) => onValue(e.target.value)}
        className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm placeholder:text-charcoal-muted focus:outline-none disabled:opacity-60" {...rest} />
    </div>
  );
}

type AreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> & { error?: string; onValue: (v: string) => void };

export function TextArea({ id = '', error, onValue, ...rest }: AreaProps) {
  return <textarea rows={2} {...described(id, error)} onChange={(e) => onValue(e.target.value)} className={`p-3 ${controlClass(error)}`} {...rest} />;
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4" aria-label={title.replace(/^\d+\.\s*/, '')}>
      <h3 className="border-b border-warm-200 pb-2 text-base font-semibold">{title}</h3>
      {children}
    </section>
  );
}
