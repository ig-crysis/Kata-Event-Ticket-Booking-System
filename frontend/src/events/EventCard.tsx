import { CalendarDays, MapPin } from 'lucide-react';
import { useId } from 'react';

import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatDateTime, formatPrice } from '../lib/format';
import { categoryNames, type EventCategory, type TicketEvent } from './event';
import { type EventState, eventState, reasonNotToBook } from './eventState';

const looks: Record<EventCategory, { badge: BadgeTone; stub: string }> = {
  CONCERT: { badge: 'concert', stub: 'bg-stock-concert' },
  CONFERENCE: { badge: 'conference', stub: 'bg-stock-conference' },
  SPORTS: { badge: 'sports', stub: 'bg-stock-sports' },
  THEATRE: { badge: 'theatre', stub: 'bg-stock-theatre' },
  OTHER: { badge: 'other', stub: 'bg-stock-other' },
};

const stateBadges: Record<Exclude<EventState, 'available'>, { tone: BadgeTone; text: string }> = {
  started: { tone: 'neutral', text: 'Started' },
  soldOut: { tone: 'alert', text: 'Sold out' },
  fewSeats: { tone: 'warning', text: 'Few seats left' },
};

function seatsText(seats: number): string {
  if (seats === 0) return 'No seats left';
  return seats === 1 ? '1 seat left' : `${seats} seats left`;
}

interface EventCardProps {
  event: TicketEvent;
  /** The current time in milliseconds. */
  now: number;
  onBook: (event: TicketEvent) => void;
}

/** An event as a printed ticket, with the price on the stub. */
export function EventCard({ event, now, onBook }: EventCardProps) {
  const state = eventState(event, now);
  const stateId = useId();
  const look = looks[event.category];
  const reason = reasonNotToBook(event, now);
  const stateBadge = state === 'available' ? null : stateBadges[state];

  return (
    <article
      className="ticket-notches-below flex h-full flex-col overflow-hidden rounded-sheet bg-sheet"
      data-testid={`event-card-${event.code}`}
    >
      <div className="flex grow flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={look.badge} data-testid="event-category">
            {categoryNames[event.category]}
          </Badge>
          {stateBadge && (
            <Badge id={stateId} tone={stateBadge.tone} data-testid="event-state">
              {stateBadge.text}
            </Badge>
          )}
        </div>
        <div>
          <h2 className="text-3xl leading-none wrap-anywhere" data-testid="event-name">
            {event.name}
          </h2>
          <p className="mt-1 text-sm text-ink-soft" data-testid="event-code">
            {event.code}
          </p>
        </div>
        <p className="mt-auto flex gap-2">
          <CalendarDays aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cobalt" />
          <time dateTime={event.startsAt} data-testid="event-date">
            {formatDateTime(event.startsAt)}
          </time>
        </p>
        <p className="flex gap-2">
          <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cobalt" />
          <span className="min-w-0 wrap-anywhere" data-testid="event-venue">
            {event.venue}
          </span>
        </p>
      </div>
      <div
        className={`flex h-(--stub) shrink-0 items-center justify-between gap-3 border-t-2 border-dashed border-ink/40 px-5 ${look.stub}`}
      >
        <div>
          <p className="font-poster text-3xl leading-none font-extrabold" data-testid="event-price">
            {formatPrice(event.price)}
          </p>
          <p className="mt-1 text-sm font-semibold" data-testid="event-seats">
            {seatsText(event.seatsAvailable)}
          </p>
        </div>
        <Button
          disabled={reason !== null}
          title={reason ?? undefined}
          aria-label={`Book ${event.name}`}
          aria-describedby={stateBadge ? stateId : undefined}
          data-testid="book-button"
          onClick={() => onBook(event)}
        >
          Book
        </Button>
      </div>
    </article>
  );
}
