import type { TicketEvent } from './event';

/** Why nobody can book this event right now, or null when it can be booked. */
export function reasonNotToBook(_event: TicketEvent, _now: number): string | null {
  throw new Error('Not implemented');
}

export type EventState = 'started' | 'soldOut' | 'fewSeats' | 'available';

const FEW_SEATS = 10;

/** Like the API, an event counts as started from its exact start time. */
export function eventState({ startsAt, seatsAvailable }: TicketEvent, now: number): EventState {
  if (Date.parse(startsAt) <= now) return 'started';
  if (seatsAvailable === 0) return 'soldOut';
  return seatsAvailable <= FEW_SEATS ? 'fewSeats' : 'available';
}
