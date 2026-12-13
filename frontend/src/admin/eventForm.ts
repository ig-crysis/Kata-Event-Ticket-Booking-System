import type { TicketEvent } from '../events/event';
import type { FormErrors } from '../forms/useForm';

/** What the admin typed or chose. The start is in the time zone of the admin: "2030-01-05T19:30". */
export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: string;
  seatsAvailable: string;
  description: string;
}

type NewEvent = Omit<TicketEvent, 'id'>;

interface EventChanges extends Partial<NewEvent> {
  /** The seats that the admin saw. The API refuses new seats when this is no longer right. */
  expectedSeatsAvailable?: number;
}

export const EMPTY_EVENT_FORM: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  price: '',
  seatsAvailable: '',
  description: '',
};

/** The name of the time zone of the person, such as "India Standard Time". */
export function timeZoneName(): string {
  throw new Error('Not implemented');
}

export function toFormValues(_event: TicketEvent): EventFormValues {
  throw new Error('Not implemented');
}

/** The message for each field that is not right. `event` is the event that is edited. */
export function checkEvent(
  _values: EventFormValues,
  _now: number,
  _event?: TicketEvent,
): FormErrors<EventFormValues> {
  throw new Error('Not implemented');
}

/** The body to create an event. The values have to be right. */
export function toNewEvent(_values: EventFormValues): NewEvent {
  throw new Error('Not implemented');
}

/** The body to edit an event: only what differs from the event as the admin last saw it. */
export function toEventChanges(_values: EventFormValues, _event: TicketEvent): EventChanges {
  throw new Error('Not implemented');
}
