import type { TicketEvent } from './event';

export type EventState = 'started' | 'soldOut' | 'fewSeats' | 'available';

export function eventState(_event: TicketEvent, _now: number): EventState {
  throw new Error('Not implemented');
}
