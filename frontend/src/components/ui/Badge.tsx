import type { ReactNode } from 'react';

const tones = {
  concert: 'bg-stock-concert',
  conference: 'bg-stock-conference',
  sports: 'bg-stock-sports',
  theatre: 'bg-stock-theatre',
  other: 'bg-stock-other',
  alert: 'bg-serial text-white',
  warning: 'bg-marigold',
  neutral: 'bg-line',
};

export type BadgeTone = keyof typeof tones;

interface BadgeProps {
  id?: string;
  tone?: BadgeTone;
  children: ReactNode;
  'data-testid'?: string;
}

export function Badge({ tone = 'neutral', children, ...rest }: BadgeProps) {
  return (
    <span
      className={`inline-block rounded-sm px-2 py-0.5 text-sm font-semibold ${tones[tone]}`}
      {...rest}
    >
      {children}
    </span>
  );
}
