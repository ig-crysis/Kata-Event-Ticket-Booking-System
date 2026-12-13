import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  /** What the person can do next. */
  children: ReactNode;
  action?: ReactNode;
  'data-testid'?: string;
}

export function EmptyState({ title, children, action, ...rest }: EmptyStateProps) {
  return (
    <div
      className="grid justify-items-start gap-4 rounded-sheet border-2 border-dashed border-field p-8 sm:p-12"
      {...rest}
    >
      <h2 className="text-4xl leading-none">{title}</h2>
      <p className="max-w-prose text-lg">{children}</p>
      {action}
    </div>
  );
}
