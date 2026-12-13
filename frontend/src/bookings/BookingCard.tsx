import type { ReactNode } from 'react';

import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatDateTime, formatPrice } from '../lib/format';
import type { MyBooking } from './booking';

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

interface BookingCardProps {
  booking: MyBooking;
  /** Without it there is no button to cancel. */
  onCancel?: () => void;
}

/** A booking: a card on a phone, a row on a wide screen. */
export function BookingCard({ booking, onCancel }: BookingCardProps) {
  const { id, event, tickets, totalPrice, bookedAt, status } = booking;
  const isConfirmed = status === 'CONFIRMED';

  return (
    <article
      className="grid gap-4 rounded-sheet bg-sheet p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-8"
      data-testid={`booking-card-${id}`}
    >
      <div className="flex items-start justify-between gap-4 lg:col-span-2">
        <h2 className="text-3xl leading-none wrap-anywhere" data-testid="booking-event">
          {event.name}
        </h2>
        <Badge tone={isConfirmed ? 'sports' : 'neutral'} data-testid="booking-status">
          {isConfirmed ? 'Confirmed' : 'Cancelled'}
        </Badge>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-[3fr_3fr_1fr_2fr_3fr]">
        <Detail label="Date">
          <time dateTime={event.startsAt} data-testid="booking-date">
            {formatDateTime(event.startsAt)}
          </time>
        </Detail>
        <Detail label="Venue">
          <span data-testid="booking-venue">{event.venue}</span>
        </Detail>
        <Detail label="Tickets">
          <span data-testid="booking-ticket-count">{tickets}</span>
        </Detail>
        <Detail label="Total price">
          <span data-testid="booking-total-price">{formatPrice(totalPrice)}</span>
        </Detail>
        <Detail label="Booked at">
          <time dateTime={bookedAt} data-testid="booking-booked-at">
            {formatDateTime(bookedAt)}
          </time>
        </Detail>
      </dl>
      {onCancel && (
        <Button
          variant="secondary"
          className="justify-self-start"
          aria-label={`Cancel booking for ${event.name}`}
          data-testid="cancel-button"
          onClick={onCancel}
        >
          Cancel
        </Button>
      )}
    </article>
  );
}
