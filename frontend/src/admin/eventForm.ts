import { eventCategories, type EventCategory, type TicketEvent } from '../events/event';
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

// The same rules as backend/src/modules/events/event.schemas.ts. The API checks everything again.
const CODE = /^[A-Za-z0-9-]{3,20}$/;
const MAX_NAME_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_PRICE = 99_999_999.99;
const MAX_SEATS = 2_147_483_647;
const NULL_OR_LONE_SURROGATE = /[\0\p{Surrogate}]/u;

const START = /^\d{4,6}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** The name of the time zone of the person, such as "India Standard Time". */
export function timeZoneName(): string {
  const format = new Intl.DateTimeFormat(navigator.language, { timeZoneName: 'longGeneric' });
  return format.formatToParts().find(({ type }) => type === 'timeZoneName')?.value ?? '';
}

/** A date and time for a datetime-local field, which has no time zone. */
function toLocalText(date: Date): string {
  const pad = (value: number, length = 2) => String(value).padStart(length, '0');
  const day = [pad(date.getFullYear(), 4), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Null when there is no such day, or no such time on the day that the clocks change. */
function readStart(text: string): Date | null {
  const [year = 0, month = 0, day = 0, hours = 0, minutes = 0] = text.split(/[-T:]/).map(Number);
  const start = new Date(2000, 0, 1);
  start.setFullYear(year, month - 1, day); // Unlike new Date(), this allows year 99.
  start.setHours(hours, minutes);
  return toLocalText(start) === text ? start : null;
}

/** NaN for everything else than plain digits, such as "1e3" or "0x10". */
function readNumber(text: string): number {
  return /^-?\d*\.?\d+$/.test(text.trim()) ? Number(text) : NaN;
}

export function toFormValues(event: TicketEvent): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalText(new Date(event.startsAt)),
    price: String(event.price),
    seatsAvailable: String(event.seatsAvailable),
    description: (event.description ?? '').replaceAll('\r\n', '\n'), // Like a textarea does.
  };
}

function checkCode(code: string): string | undefined {
  if (!code.trim()) return 'Code is required';
  if (!CODE.test(code.trim())) return 'Code must be 3 to 20 letters, digits or hyphens';
}

function checkText(label: string, text: string, maxLength: number): string | undefined {
  if (text.trim().length > maxLength) return `${label} is too long`;
  if (NULL_OR_LONE_SURROGATE.test(text)) return `${label} contains an invalid character`;
}

function checkRequiredText(label: string, text: string): string | undefined {
  return text.trim() ? checkText(label, text, MAX_NAME_LENGTH) : `${label} is required`;
}

function checkStart(text: string, now: number): string | undefined {
  if (!START.test(text)) return 'Start must be a date and time';
  const start = readStart(text);
  if (!start) return 'Start must be a date and time that exists';
  if (start.getUTCFullYear() > 9999) return 'Start is too far in the future';
  if (start.getTime() <= now) return 'Start must be in the future';
}

function checkPrice(text: string): string | undefined {
  const price = readNumber(text);
  if (Number.isNaN(price)) return 'Price must be a number';
  if (price < 0) return 'Price must be 0 or more';
  if (price > MAX_PRICE) return 'Price is too high';
  if (!/^\d+(\.\d{1,2})?$/.test(String(price))) return 'Price can have at most 2 decimals';
}

function checkSeats(text: string): string | undefined {
  const seats = readNumber(text);
  if (seats > MAX_SEATS) return 'Too many seats';
  if (!Number.isInteger(seats) || seats < 0) return 'Seats must be a whole number of 0 or more';
}

/** The message for each field that is not right. `event` is the event that is edited. */
export function checkEvent(
  values: EventFormValues,
  now: number,
  event?: TicketEvent,
): FormErrors<EventFormValues> {
  const isOldStart = event && values.startsAt === toFormValues(event).startsAt;
  const errors: FormErrors<EventFormValues> = {
    code: checkCode(values.code),
    name: checkRequiredText('Name', values.name),
    venue: checkRequiredText('Venue', values.venue),
    category: eventCategories.some((category) => category === values.category)
      ? undefined
      : 'Choose a category',
    startsAt: isOldStart ? undefined : checkStart(values.startsAt, now),
    price: checkPrice(values.price),
    seatsAvailable: checkSeats(values.seatsAvailable),
    description: checkText('Description', values.description, MAX_DESCRIPTION_LENGTH),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
}

/** The body to create an event. The values have to be right. */
export function toNewEvent(values: EventFormValues): NewEvent {
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category as EventCategory,
    startsAt: readStart(values.startsAt)?.toISOString() ?? '',
    price: readNumber(values.price),
    seatsAvailable: readNumber(values.seatsAvailable),
    description: values.description.trim() || null,
  };
}

/** The body to edit an event: only what differs from the event as the admin last saw it. */
export function toEventChanges(values: EventFormValues, event: TicketEvent): EventChanges {
  // The old event goes through the form too. Otherwise the seconds of its start would be a change.
  const before = toNewEvent(toFormValues(event));
  const after = toNewEvent(values);
  const fields = Object.keys(after) as (keyof NewEvent)[];

  const changes: EventChanges = Object.fromEntries(
    fields.filter((field) => after[field] !== before[field]).map((field) => [field, after[field]]),
  );
  if (changes.seatsAvailable === undefined) return changes;
  return { ...changes, expectedSeatsAvailable: event.seatsAvailable };
}
