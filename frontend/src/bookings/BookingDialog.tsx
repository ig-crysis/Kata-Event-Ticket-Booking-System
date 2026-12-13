import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { Button, buttonStyle } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import type { TicketEvent } from '../events/event';
import { reasonNotToBook } from '../events/eventState';
import { FormError } from '../forms/FormError';
import { useForm } from '../forms/useForm';
import { api } from '../lib/api';
import { mayHaveWorked } from '../lib/apiError';
import { formatDateTime, formatPrice } from '../lib/format';
import type { Booking } from './booking';

interface BookingDialogProps {
  event: TicketEvent;
  /** The current time in milliseconds. */
  now: number;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
  /** Called after every error, because the number of seats is probably wrong then. */
  onFailed: () => void;
}

function checkTickets(tickets: string, seats: number): string | undefined {
  if (!/^\d+$/.test(tickets) || Number(tickets) < 1) return 'Enter a whole number of 1 or more';
  if (Number(tickets) > seats) {
    return seats === 1 ? 'Only 1 seat is left' : `Only ${seats} seats are left`;
  }
}

/** Calculates in hundredths, because 3 × 0.1 is not exactly 0.3 in JavaScript. */
const totalOf = (price: number, tickets: number) => (Math.round(price * 100) * tickets) / 100;

export function BookingDialog({ event, now, onClose, onBooked, onFailed }: BookingDialogProps) {
  /** The booking got no clear answer, so nobody knows whether it was made. */
  const [isUncertain, setIsUncertain] = useState(false);
  const seats = event.seatsAvailable;

  const { form, field, values, change, formError, isSending } = useForm({
    initialValues: { tickets: '1' },
    validate: ({ tickets }) => {
      const error = checkTickets(tickets, seats);
      return error ? { tickets: error } : {};
    },
    send: async ({ tickets }) => {
      try {
        onBooked(await api.post<Booking>(`/events/${event.id}/book`, { tickets: Number(tickets) }));
      } catch (error) {
        onFailed();
        if (!mayHaveWorked(error)) throw error;
        setIsUncertain(true);
      }
    },
  });

  const reason = reasonNotToBook(event, now);
  const count = Number(values.tickets) || 0;
  const isCountValid = !checkTickets(values.tickets, seats);
  const changeBy = (step: number) => {
    const next = Math.min(Math.max(Math.trunc(count) + step, 1), Math.max(seats, 1));
    change('tickets', String(next));
  };

  const stepButton = 'size-11 shrink-0 px-0!';

  return (
    <Modal
      open
      title={`Book ${event.name}`}
      data-testid="booking-dialog"
      onClose={() => {
        if (!isSending) onClose(); // Otherwise nobody would see whether it worked.
      }}
    >
      <p>
        <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>, {event.venue}
      </p>
      {event.description && <p className="mt-2 wrap-anywhere text-ink-soft">{event.description}</p>}

      {isUncertain ? (
        <div className="mt-6 grid gap-5">
          <p
            role="alert"
            className="rounded-control border-2 border-serial px-4 py-3"
            data-testid="booking-uncertain"
          >
            <strong>Your booking may have been made.</strong> The server did not give a clear
            answer. Look at your bookings before you try again, so that you do not book twice.
          </p>
          <Link to="/bookings" className={buttonStyle()} data-testid="booking-check-link">
            Go to my bookings
          </Link>
        </div>
      ) : (
        <form {...form} className="mt-6 grid gap-5" data-testid="booking-form">
          <FormError data-testid="booking-error">{formError}</FormError>
          <div className="flex items-start gap-3">
            <div className="grow">
              <Input
                label="Tickets"
                type="number"
                inputMode="numeric"
                min={1}
                max={seats}
                data-testid="booking-tickets"
                {...field('tickets')}
              />
            </div>
            <div className="flex gap-2 pt-7.5">
              <Button
                variant="secondary"
                className={stepButton}
                aria-label="One ticket less"
                disabled={count <= 1}
                data-testid="booking-fewer"
                onClick={() => changeBy(-1)}
              >
                <Minus aria-hidden="true" />
              </Button>
              <Button
                variant="secondary"
                className={stepButton}
                aria-label="One ticket more"
                disabled={count >= seats}
                data-testid="booking-more"
                onClick={() => changeBy(1)}
              >
                <Plus aria-hidden="true" />
              </Button>
            </div>
          </div>
          <p className="flex items-baseline justify-between gap-4 border-t-2 border-dashed border-line pt-4">
            <span className="font-semibold">Total</span>
            <output
              className="font-poster text-4xl leading-none font-extrabold"
              data-testid="booking-total"
            >
              {isCountValid ? formatPrice(totalOf(event.price, count)) : '–'}
            </output>
          </p>
          {reason && !formError && (
            <p className="font-semibold text-serial" data-testid="booking-reason">
              {reason}
            </p>
          )}
          <Button
            type="submit"
            loading={isSending}
            disabled={reason !== null}
            data-testid="booking-confirm"
          >
            Confirm booking
          </Button>
        </form>
      )}
    </Modal>
  );
}
