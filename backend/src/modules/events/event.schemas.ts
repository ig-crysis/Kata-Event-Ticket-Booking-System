import { z } from 'zod';

import { eventCategories, MAX_SEATS } from '../../domain/event';
import { isStorableText } from '../../lib/storableText';

export const MAX_PRICE = 99_999_999.99; // Decimal(10,2)

const CODE_RULE = 'Code must be 3 to 20 letters, digits or hyphens';
const START_RULE = 'Start must be an ISO 8601 date and time';
export const CATEGORY_RULE = `Category must be one of ${eventCategories.join(', ')}`;
const SEATS_RULE = 'Seats must be a whole number of 0 or more';

const requiredText = (label: string, maxLength: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(maxLength, `${label} is too long`)
    .refine(isStorableText, `${label} contains an invalid character`);

const hasAtMostTwoDecimals = (price: number) => /^-?\d+(\.\d{1,2})?$/.test(String(price));

/** Later years do not fit the date format that the API and the database layer use. */
export const isWithinYear9999 = (date: Date) => date.getUTCFullYear() <= 9999;

export const createEventSchema = z.object({
  code: z
    .string({ error: 'Code is required' })
    .trim()
    .regex(/^[A-Za-z0-9-]{3,20}$/, CODE_RULE),
  name: requiredText('Name', 200),
  venue: requiredText('Venue', 200),
  category: z.enum(eventCategories, { error: CATEGORY_RULE }),
  startsAt: z.iso
    .datetime({ offset: true, error: START_RULE })
    .transform((startsAt) => new Date(startsAt))
    .refine(isWithinYear9999, 'Start is too far in the future'),
  price: z
    .number({ error: 'Price must be a number' })
    .min(0, 'Price must be 0 or more')
    .max(MAX_PRICE, 'Price is too high')
    .refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimals'),
  seatsAvailable: z.int({ error: SEATS_RULE }).min(0, SEATS_RULE).max(MAX_SEATS, 'Too many seats'),
  description: z
    .string({ error: 'Description must be text' })
    .trim()
    .max(2000, 'Description is too long')
    .refine(isStorableText, 'Description contains an invalid character')
    .transform((description) => description || null)
    .nullable()
    .optional(),
});

/**
 * Every field is optional; a field that is sent follows the same rules as on creation.
 * Changing the seats also needs the number the admin saw, because users may be booking.
 */
export const updateEventSchema = createEventSchema
  .partial()
  .extend({ expectedSeatsAvailable: createEventSchema.shape.seatsAvailable.optional() })
  .refine(
    ({ seatsAvailable, expectedSeatsAvailable }) =>
      seatsAvailable === undefined || expectedSeatsAvailable !== undefined,
    {
      path: ['expectedSeatsAvailable'],
      error: 'Send the current number of seats too, so that new bookings are not overwritten',
    },
  );

const ADD_SEATS_RULE = 'Seats must be a whole number of 1 or more';

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: ADD_SEATS_RULE })
    .refine((seats) => Number.isInteger(seats) && seats >= 1, ADD_SEATS_RULE)
    .max(MAX_SEATS, 'Too many seats'),
});
