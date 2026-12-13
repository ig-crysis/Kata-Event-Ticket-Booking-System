import type { TicketEvent } from './event';

export const sortings = ['date', 'price', 'price-desc'] as const;

export type Sorting = (typeof sortings)[number];

/** Reads the order from the web address. The soonest event comes first unless it says otherwise. */
export function readSorting(params: URLSearchParams): Sorting {
  return sortings.find((sorting) => sorting === params.get('sort')) ?? 'date';
}

const byDate = (a: TicketEvent, b: TicketEvent) => Date.parse(a.startsAt) - Date.parse(b.startsAt);

/** A sorted copy. Events with the same price are sorted by date. */
export function sortEvents(events: TicketEvent[], sorting: Sorting): TicketEvent[] {
  const sign = { date: 0, price: 1, 'price-desc': -1 }[sorting];
  return [...events].sort((a, b) => sign * (a.price - b.price) || byDate(a, b));
}
