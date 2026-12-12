import { z } from 'zod';

import { eventCategories } from '../../domain/event';
import type { EventFilters } from '../../domain/eventRepository';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A search form sends empty fields too; those count as "not given". */
const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    schema.optional(),
  );

const text = z.string().trim();

/** A date without a time stands for the whole day in UTC. */
const moment = (timeForDateOnly: string) =>
  z
    .string()
    .transform((value) => new Date(DATE_ONLY.test(value) ? value + timeForDateOnly : value));

const price = z.string().transform(Number);

export const searchEventsSchema = z
  .object({
    q: optionalParam(text),
    name: optionalParam(text),
    venue: optionalParam(text),
    category: optionalParam(z.enum(eventCategories)),
    from: optionalParam(moment('T00:00:00.000Z')),
    to: optionalParam(moment('T23:59:59.999Z')),
    minPrice: optionalParam(price),
    maxPrice: optionalParam(price),
  })
  .transform(({ q, name, venue, ...filters }): EventFilters => ({
    ...filters,
    nameContains: [q, name].filter((part) => part !== undefined),
    venueContains: venue,
  }));
