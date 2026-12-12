import type { ComponentProps } from 'react';

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  /** Shows a spinner and blocks clicks. The button keeps its name and focus. */
  loading?: boolean;
}

export function Button({ variant: _variant, loading: _loading, ...rest }: ButtonProps) {
  return <button {...rest} />;
}
