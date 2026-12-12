import { z } from 'zod';

import { eventCategories } from '../../domain/event';
import type { EventFilters } from '../../domain/eventRepository';
import { isStorableText } from '../../lib/storableText';
import { CATEGORY_RULE, isWithinYear9999, MAX_PRICE } from './event.schemas';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DECIMAL_NUMBER = /^\d+(\.\d+)?$/;

/** A search form sends empty fields too; those count as "not given". */
const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    schema.optional(),
  );

const text = (label: string) =>
  z
    .string({ error: `${label} must be given once` })
    .trim()
    .max(200, `${label} is too long`)
    .refine(isStorableText, `${label} contains an invalid character`);

/** Accepts a date and time with a time zone, or a date alone, which gets the given time in UTC. */
const moment = (label: string, timeForDateOnly: string) =>
  z
    .preprocess(
      (value) =>
        typeof value === 'string' && DATE_ONLY.test(value) ? value + timeForDateOnly : value,
      z.iso.datetime({
        offset: true,
        error: `${label} must be a date (2030-01-31) or an ISO 8601 date and time`,
      }),
    )
    .transform((value) => new Date(value))
    .refine((date) => date.getUTCFullYear() >= 0, `${label} is too far in the past`)
    .refine(isWithinYear9999, `${label} is too far in the future`);

const price = (label: string) => {
  const rule = `${label} must be a number of 0 or more`;
  return z
    .string({ error: rule })
    .regex(DECIMAL_NUMBER, { error: rule, abort: true })
    .transform(Number)
    .refine((value) => value <= MAX_PRICE, `${label} is too high`);
};

export const searchEventsSchema = z
  .object({
    q: optionalParam(text('Search text')),
    name: optionalParam(text('Name')),
    venue: optionalParam(text('Venue')),
    category: optionalParam(z.enum(eventCategories, { error: CATEGORY_RULE })),
    from: optionalParam(moment('From', 'T00:00:00.000Z')),
    to: optionalParam(moment('To', 'T23:59:59.999Z')),
    minPrice: optionalParam(price('Min price')),
    maxPrice: optionalParam(price('Max price')),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ['from'],
    error: 'From must not be later than to',
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { path: ['minPrice'], error: 'Min price must not be higher than max price' },
  )
  .transform(({ q, name, venue, ...filters }): EventFilters => ({
    ...filters,
    nameContains: [q, name].filter((part) => part !== undefined),
    venueContains: venue,
  }));
