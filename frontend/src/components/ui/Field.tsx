import type { ComponentProps } from 'react';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
}

export function Input({
  label: _label,
  error: _error,
  hint: _hint,
  ...rest
}: FieldProps & ComponentProps<'input'>) {
  return <input {...rest} />;
}

export function Select({
  label: _label,
  error: _error,
  hint: _hint,
  ...rest
}: FieldProps & ComponentProps<'select'>) {
  return <select {...rest} />;
}
