import { useState } from 'react';

import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import type { TicketEvent } from '../events/event';
import { FormError } from '../forms/FormError';
import { useForm } from '../forms/useForm';
import { api } from '../lib/api';
import { mayHaveWorked } from '../lib/apiError';

/** The largest number of seats that the API can store. */
const MAX_SEATS = 2_147_483_647;

interface AddSeatsDialogProps {
  event: TicketEvent;
  onClose: () => void;
  onSaved: (event: TicketEvent) => void;
  /** Called with the newer state of the event when adding seats got no clear answer. */
  onReloaded: (event: TicketEvent) => void;
}

/** What is known after a request without a clear answer. */
interface Uncertain {
  added: number;
  seatsNow: number | 'loading' | 'unknown';
}

function checkSeats(seats: string): string | undefined {
  if (!/^\d+$/.test(seats) || Number(seats) < 1) return 'Seats must be a whole number of 1 or more';
  if (Number(seats) > MAX_SEATS) return 'Too many seats';
}

const seatCount = (seats: number) => (seats === 1 ? '1 seat' : `${seats} seats`);

export function AddSeatsDialog({ event, onClose, onSaved, onReloaded }: AddSeatsDialogProps) {
  const [seatsBefore] = useState(event.seatsAvailable); // The event changes when it loads again.
  const [uncertain, setUncertain] = useState<Uncertain>();

  const compareSeats = async (added: number) => {
    setUncertain({ added, seatsNow: 'loading' });
    const newer = await api.get<TicketEvent>(`/events/${event.id}`).catch(() => null);
    setUncertain({ added, seatsNow: newer ? newer.seatsAvailable : 'unknown' });
    if (newer) onReloaded(newer);
  };

  const { form, field, formError, isSending } = useForm({
    initialValues: { seats: '' },
    validate: ({ seats }) => {
      const error = checkSeats(seats);
      return error ? { seats: error } : {};
    },
    send: async (values) => {
      const seats = Number(values.seats);
      try {
        onSaved(await api.post<TicketEvent>(`/events/${event.id}/add-seats`, { seats }));
      } catch (error) {
        if (!mayHaveWorked(error)) throw error;
        void compareSeats(seats); // Not awaited, so that the dialog can be closed meanwhile.
      }
    },
  });

  const close = () => {
    if (!isSending) onClose(); // Otherwise nobody would see whether it worked.
  };

  return (
    <Modal open title={`Add seats to ${event.name}`} data-testid="add-seats-dialog" onClose={close}>
      {uncertain ? (
        <div className="grid gap-5">
          <UncertainMessage seatsBefore={seatsBefore} {...uncertain} />
          <Button data-testid="add-seats-close" onClick={close}>
            Close
          </Button>
        </div>
      ) : (
        <form {...form} className="grid gap-5">
          <FormError data-testid="add-seats-error">{formError}</FormError>
          <p>
            Available now: <strong>{seatCount(event.seatsAvailable)}</strong>
          </p>
          <Input
            label="Seats to add"
            type="number"
            inputMode="numeric"
            min={1}
            data-testid="add-seats-input"
            {...field('seats')}
          />
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" data-testid="add-seats-cancel" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" loading={isSending} data-testid="add-seats-submit">
              Add seats
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function UncertainMessage({ added, seatsBefore, seatsNow }: Uncertain & { seatsBefore: number }) {
  return (
    <div
      role="alert"
      className="grid gap-2 rounded-control border-2 border-serial px-4 py-3"
      data-testid="add-seats-uncertain"
    >
      <p>
        <strong>{seatCount(added)} may have been added.</strong> The server did not give a clear
        answer.
      </p>
      <p>
        There {seatsBefore === 1 ? 'was' : 'were'} {seatCount(seatsBefore)}.{' '}
        {seatsNow === 'loading' && 'Loading the number of seats now…'}
        {seatsNow === 'unknown' &&
          'The number of seats could not be loaded. Check the table before you try again.'}
        {typeof seatsNow === 'number' && `Now there ${seatsNow === 1 ? 'is' : 'are'} ${seatsNow}.`}
      </p>
      {typeof seatsNow === 'number' && (
        <p>Bookings and cancellations can change this number too.</p>
      )}
    </div>
  );
}
