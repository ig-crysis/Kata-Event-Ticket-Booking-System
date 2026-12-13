import { useState } from 'react';

import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { categoryNames, eventCategories, type TicketEvent } from '../events/event';
import { FormError } from '../forms/FormError';
import { useForm } from '../forms/useForm';
import { api } from '../lib/api';
import { ApiError, mayHaveWorked } from '../lib/apiError';
import {
  checkEvent,
  EMPTY_EVENT_FORM,
  type EventFormValues,
  timeZoneName,
  toEventChanges,
  toFormValues,
  toNewEvent,
} from './eventForm';

interface EventFormDialogProps {
  /** The event to edit. Without it, the form creates a new one. */
  event?: TicketEvent;
  onClose: () => void;
  onSaved: (event: TicketEvent) => void;
  /** Called with the newest state of the event when its seats changed while the form was open. */
  onReloaded: (event: TicketEvent) => void;
  /** Creating got no clear answer, so nobody knows whether the event exists now. */
  onUncertain: () => void;
}

export function EventFormDialog(props: EventFormDialogProps) {
  const { onClose, onSaved, onReloaded, onUncertain } = props;
  // The event as it was when the form opened. With a newer one, the old values in the form would look
  // like changes of the admin.
  const [opened] = useState(props.event);
  /** The available seats after the API refused an old number. Nothing else may change this. */
  const [newSeats, setNewSeats] = useState<number>();
  /** The name of the event that may have been created. */
  const [uncertainName, setUncertainName] = useState<string>();

  const create = async (values: EventFormValues) => {
    const event = toNewEvent(values);
    try {
      onSaved(await api.post<TicketEvent>('/events', event));
    } catch (error) {
      if (!mayHaveWorked(error)) throw error;
      setUncertainName(event.name);
      onUncertain();
    }
  };

  const loadNewSeats = async (id: string) => {
    try {
      const latest = await api.get<TicketEvent>(`/events/${id}`);
      setNewSeats(latest.seatsAvailable);
      onReloaded(latest);
    } catch (error) {
      // The old number stays, so the API refuses the next try too instead of undoing bookings.
      if (!(error instanceof ApiError)) throw error;
    }
  };

  const save = async (values: EventFormValues, event: TicketEvent) => {
    const changes = toEventChanges(values, {
      ...event,
      seatsAvailable: newSeats ?? event.seatsAvailable,
    });
    if (Object.keys(changes).length === 0) return onClose();

    try {
      onSaved(await api.put<TicketEvent>(`/events/${event.id}`, changes));
    } catch (error) {
      // Trying again is safe even without an answer, because the API checks the old number of seats.
      if (error instanceof ApiError && error.code === 'SEATS_CHANGED') await loadNewSeats(event.id);
      throw error;
    }
  };

  const { form, field, formError, isSending } = useForm({
    initialValues: opened ? toFormValues(opened) : EMPTY_EVENT_FORM,
    validate: (values) => checkEvent(values, Date.now(), opened),
    send: (values) => (opened ? save(values, opened) : create(values)),
    fieldOfCode: { EVENT_CODE_TAKEN: 'code', SEATS_CHANGED: 'seatsAvailable' },
  });

  const close = () => {
    if (!isSending) onClose(); // Otherwise nobody would see whether it worked.
  };

  return (
    <Modal
      open
      title={opened ? `Edit ${opened.name}` : 'Create event'}
      data-testid="event-form-dialog"
      onClose={close}
    >
      {uncertainName !== undefined ? (
        <div className="grid gap-5">
          <p
            role="alert"
            className="rounded-control border-2 border-serial px-4 py-3 wrap-anywhere"
            data-testid="event-form-uncertain"
          >
            <strong>{uncertainName} may have been created.</strong> The server did not give a clear
            answer. The list of events is loading again. Look there before you try again, so that
            you do not create the event twice.
          </p>
          <Button data-testid="event-form-close" onClick={close}>
            Back to the list
          </Button>
        </div>
      ) : (
        <form {...form} className="grid gap-5" data-testid="event-form">
          <FormError data-testid="event-form-error">{formError}</FormError>
          <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
            <Input
              label="Code"
              hint="3 to 20 letters, digits or hyphens"
              autoComplete="off"
              data-testid="event-form-code"
              {...field('code')}
            />
            <Input
              label="Name"
              autoComplete="off"
              data-testid="event-form-name"
              {...field('name')}
            />
            <Input
              label="Venue"
              autoComplete="off"
              data-testid="event-form-venue"
              {...field('venue')}
            />
            <Select label="Category" data-testid="event-form-category" {...field('category')}>
              <option value="">Choose a category</option>
              {eventCategories.map((category) => (
                <option key={category} value={category}>
                  {categoryNames[category]}
                </option>
              ))}
            </Select>
            <div className="sm:col-span-2">
              <Input
                label="Start"
                type="datetime-local"
                hint={`In your time zone: ${timeZoneName()}`}
                max="9999-12-31T23:59"
                data-testid="event-form-starts-at"
                {...field('startsAt')}
              />
            </div>
            {/* Not type="number": scrolling over such a field can change the number by accident. */}
            <Input
              label="Price"
              hint="0 for a free event"
              inputMode="decimal"
              autoComplete="off"
              data-testid="event-form-price"
              {...field('price')}
            />
            <Input
              label="Available seats"
              hint={newSeats === undefined ? undefined : `Available now: ${newSeats}`}
              inputMode="numeric"
              autoComplete="off"
              data-testid="event-form-seats"
              {...field('seatsAvailable')}
            />
            <div className="sm:col-span-2">
              <Textarea
                label="Description (optional)"
                rows={4}
                data-testid="event-form-description"
                {...field('description')}
              />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" data-testid="event-form-cancel" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" loading={isSending} data-testid="event-form-submit">
              {opened ? 'Save changes' : 'Create event'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
