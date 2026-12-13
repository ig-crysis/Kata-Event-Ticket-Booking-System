import type { ComponentProps, MouseEvent } from 'react';

import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-marigold text-ink hover:bg-marigold-deep',
  secondary: 'bg-sheet text-cobalt-deep ring-2 ring-inset ring-cobalt hover:bg-paper',
  quiet: 'text-cobalt-deep underline-offset-4 hover:underline',
  danger: 'bg-serial text-white hover:bg-serial-deep',
};

/** The look of a button, also for links that act as one. */
export function buttonStyle(variant: ButtonVariant = 'primary'): string {
  return `relative inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 py-2 font-bold transition-colors disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:ring-0 ${variants[variant]}`;
}

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  /** Shows a spinner and blocks clicks. The button keeps its name and focus. */
  loading?: boolean;
}

export function Button({
  variant,
  loading = false,
  className = '',
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // The disabled attribute would drop the focus, so a loading button only ignores the click.
    if (loading) event.preventDefault();
    else onClick?.(event);
  };

  return (
    <button
      type="button"
      aria-busy={loading || undefined}
      className={`${buttonStyle(variant)} ${className}`}
      onClick={handleClick}
      {...rest}
    >
      <span className={loading ? 'opacity-0' : 'contents'}>{children}</span>
      {loading && <Spinner className="absolute" />}
    </button>
  );
}
