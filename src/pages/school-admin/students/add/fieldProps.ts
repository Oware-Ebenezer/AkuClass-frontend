// Shared class names and aria wiring for the Add Student form controls.

export const controlClass = (error?: string) =>
  `w-full rounded-lg border bg-warm-100 text-sm placeholder:text-charcoal-muted focus:bg-surface focus:outline-2 focus:outline-teal disabled:opacity-60 ${error ? 'border-danger' : 'border-warm-200'}`;

/** aria props a control inside <Field> needs. */
export const described = (id: string, error?: string, hint?: boolean, required?: boolean) => ({
  id, name: id, 'aria-invalid': error ? true : undefined, 'aria-required': required || undefined,
  'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});
