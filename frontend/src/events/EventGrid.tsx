import type { ReactNode } from 'react';

import { Skeleton } from '../components/ui/Skeleton';
import type { TicketEvent } from './event';
import { EventCard } from './EventCard';

const gridStyle = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

interface EventGridProps {
  events: TicketEvent[];
  now: number;
  /** Newer events are on their way. */
  isLoading: boolean;
  onBook: (event: TicketEvent) => void;
}

export function EventGrid({ events, now, isLoading, onBook }: EventGridProps) {
  return (
    <ul
      aria-busy={isLoading}
      className={`${gridStyle} transition-opacity ${isLoading ? 'opacity-60' : ''}`}
      data-testid="events-list"
    >
      {events.map((event) => (
        <li key={event.id}>
          <EventCard event={event} now={now} onBook={onBook} />
        </li>
      ))}
    </ul>
  );
}

function PlaceholderCard(): ReactNode {
  return (
    <div className="grid gap-3 rounded-sheet bg-sheet p-5">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-8" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="mt-4 h-5" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="mt-4 h-10" />
    </div>
  );
}

export function EventGridPlaceholder() {
  return (
    <div role="status" data-testid="events-loading">
      <span className="sr-only">Loading the events</span>
      <div className={gridStyle}>
        {Array.from({ length: 8 }, (_, index) => (
          <PlaceholderCard key={index} />
        ))}
      </div>
    </div>
  );
}
