import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  'data-testid'?: string;
}

/** A plain white sheet for forms and lists. */
export function Card({ children, className = '', ...rest }: CardProps) {
  return (
    <div className={`rounded-sheet bg-sheet p-6 ${className}`} {...rest}>
      {children}
    </div>
  );
}

interface TicketCardProps extends CardProps {
  /** The part that would be torn off at the door. */
  stub: ReactNode;
  /** Background class of the ticket stock, such as "bg-stock-concert". */
  stock?: string;
}

/** A sheet in the shape of a printed ticket, with notches where the stub is torn off. */
export function TicketCard({
  children,
  stub,
  stock = 'bg-sheet',
  className = '',
  ...rest
}: TicketCardProps) {
  return (
    <div className={`ticket-notches flex rounded-sheet ${stock} ${className}`} {...rest}>
      <div className="min-w-0 grow p-5">{children}</div>
      <div className="my-4 grid w-(--stub,7rem) shrink-0 place-items-center border-l-2 border-dashed border-ink/40 px-3 text-center">
        {stub}
      </div>
    </div>
  );
}
