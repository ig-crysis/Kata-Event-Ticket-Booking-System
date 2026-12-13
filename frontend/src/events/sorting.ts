import type { TicketEvent } from './event';

export const sortings = ['date', 'price', 'price-desc'] as const;

export type Sorting = (typeof sortings)[number];

export function readSorting(_params: URLSearchParams): Sorting {
  throw new Error('Not implemented');
}

export function sortEvents(_events: TicketEvent[], _sorting: Sorting): TicketEvent[] {
  throw new Error('Not implemented');
}
