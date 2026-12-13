import { type ComponentProps, type ReactNode, useId } from 'react';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  /** The error gets this id with "-error" behind it. */
  'data-testid'?: string;
}

const controlStyle =
  'min-h-11 w-full min-w-0 rounded-control border-2 border-field bg-sheet px-3 py-2 text-ink placeholder:text-ink-soft aria-invalid:border-serial disabled:bg-paper';

/** Connects a control with its label, hint and error. */
function useField({ hint, error }: Pick<FieldProps, 'hint' | 'error'>) {
  const id = useId();
  const hintId = hint && `${id}-hint`;
  const errorId = error && `${id}-error`;
  return {
    hintId,
    errorId,
    control: {
      id,
      className: controlStyle,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
    },
  };
}

function FieldLayout({
  field,
  label,
  hint,
  error,
  testId,
  children,
}: FieldProps & { field: ReturnType<typeof useField>; testId?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={field.control.id} className="font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={field.hintId} className="text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={field.errorId}
          data-testid={testId && `${testId}-error`}
          className="text-sm font-semibold text-serial"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ label, hint, error, ...rest }: FieldProps & ComponentProps<'input'>) {
  const field = useField({ hint, error });
  return (
    <FieldLayout {...{ field, label, hint, error }} testId={rest['data-testid']}>
      <input {...field.control} {...rest} />
    </FieldLayout>
  );
}

export function Select({ label, hint, error, ...rest }: FieldProps & ComponentProps<'select'>) {
  const field = useField({ hint, error });
  return (
    <FieldLayout {...{ field, label, hint, error }} testId={rest['data-testid']}>
      <select {...field.control} {...rest} />
    </FieldLayout>
  );
}

export function Textarea({ label, hint, error, ...rest }: FieldProps & ComponentProps<'textarea'>) {
  const field = useField({ hint, error });
  return (
    <FieldLayout {...{ field, label, hint, error }} testId={rest['data-testid']}>
      <textarea {...field.control} {...rest} />
    </FieldLayout>
  );
}
