import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { Icon } from './Icon';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> { label?: string; icon?: string; error?: string; hint?: string; filled?: boolean; trailing?: ReactNode; ref?: Ref<HTMLInputElement>; }

export const Input = ({ label, icon, error, hint, filled = false, trailing, id, className = '', ...rest }: InputProps ) => {
  const auto = useId();
  const inputId = id ?? rest.name ?? auto; // the label must always point at the field
  const noteId = error || hint ? `${inputId}-note` : undefined;
  return (
    <div className={className}>
      {label && <label htmlFor={inputId} className="mb-1 block text-xs font-semibold text-charcoal-lighter">{label}</label>}
      <div className="relative flex items-center">
        {icon && <Icon name={icon} className="pointer-events-none absolute left-3 text-charcoal-muted" />}
        <input
          id={inputId}
          aria-invalid={!!error}
          aria-describedby={noteId}
          className={`h-10 w-full rounded-lg border ${filled ? 'bg-warm-100' : 'bg-surface'} ${trailing ? 'pr-11' : 'pr-3'} text-sm placeholder:text-charcoal-muted focus:outline-2 focus:outline-teal ${icon ? 'pl-10' : 'pl-3'} ${error ? 'border-danger' : 'border-warm-200'}`}
          {...rest}
        />
        {trailing}
      </div>
      {error ? <p id={noteId} className="mt-1 text-xs text-danger">{error}</p>
        : hint && <p id={noteId} className="mt-1 text-xs text-charcoal-muted">{hint}</p>}
    </div>
  );
}
