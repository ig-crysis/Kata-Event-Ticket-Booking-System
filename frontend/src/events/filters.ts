import type { FormErrors } from '../forms/useForm';
import { eventCategories } from './event';

/** What the person typed or chose. An empty text means that the filter is not used. */
export interface EventFilters {
  q: string;
  category: string;
  venue: string;
  /** Days such as "2030-01-31", in the time zone of the person. */
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

export const NO_FILTERS: EventFilters = {
  q: '',
  category: '',
  venue: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

const filterNames = Object.keys(NO_FILTERS) as (keyof EventFilters)[];

const isPrice = (text: string) => /^\d+(\.\d+)?$/.test(text);

/** The start of a day for the person, `daysLater` days after the given one. */
function startOfDay(day: string, daysLater = 0): Date {
  const [year = 0, month = 0, date = 0] = day.split('-').map(Number);
  const start = new Date(2000, 0, 1);
  start.setFullYear(year, month - 1, date + daysLater); // Unlike new Date(), this allows year 99.
  return start;
}

function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  return startOfDay(text).getDate() === Number(text.slice(-2)); // February 30 becomes March 2.
}

/** The message for each limit that cannot be used. */
export function checkFilters(filters: EventFilters): FormErrors<EventFilters> {
  const { from, to, minPrice, maxPrice } = filters;
  const errors: FormErrors<EventFilters> = {};

  for (const name of ['from', 'to'] as const) {
    if (filters[name] && !isDay(filters[name])) errors[name] = 'Enter a day that exists';
  }
  for (const name of ['minPrice', 'maxPrice'] as const) {
    if (filters[name] && !isPrice(filters[name])) errors[name] = 'Enter a number of 0 or more';
  }
  if (from && to && !errors.from && !errors.to && from > to) {
    errors.to = 'This day is before the first one';
  }
  if (minPrice && maxPrice && !errors.minPrice && Number(minPrice) > Number(maxPrice)) {
    errors.maxPrice ??= 'This is below the lowest price';
  }
  return errors;
}

/** Reads the filters from the web address. Anybody can change it, so wrong values are ignored. */
export function readFilters(params: URLSearchParams): EventFilters {
  const filters = { ...NO_FILTERS };
  for (const name of filterNames) filters[name] = params.get(name) ?? '';

  if (!eventCategories.some((category) => category === filters.category)) filters.category = '';

  const errors = checkFilters(filters);
  // A last limit that is fine by itself is in the wrong order, so neither of the two makes sense.
  if (errors.to && isDay(filters.to)) filters.from = '';
  if (errors.maxPrice && isPrice(filters.maxPrice)) filters.minPrice = '';
  for (const name of filterNames) if (errors[name]) filters[name] = '';
  return filters;
}

/** Puts the filters into the web address and keeps what else is there, such as the order. */
export function writeFilters(params: URLSearchParams, filters: EventFilters): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const name of filterNames) {
    if (filters[name]) next.set(name, filters[name]);
    else next.delete(name);
  }
  return next;
}

/** The parameters for /events/search. */
export function toSearchQuery(filters: EventFilters): Record<string, string> {
  const query = Object.fromEntries(Object.entries(filters).filter(([, text]) => text.trim()));
  // The API would take a plain date as a day in UTC, which starts at another time for most people.
  if (query.from) query.from = startOfDay(query.from).toISOString();
  if (query.to) query.to = new Date(startOfDay(query.to, 1).getTime() - 1).toISOString();
  return query;
}

export function countFilters(filters: EventFilters): number {
  return Object.values(filters).filter((text: string) => text.trim()).length;
}
