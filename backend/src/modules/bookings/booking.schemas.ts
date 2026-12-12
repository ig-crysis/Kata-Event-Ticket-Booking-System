import { z } from 'zod';

import { ValidationError } from '../../errors/AppError';

const TICKETS_RULE = 'Tickets must be a whole number of 1 or more';

const bookTicketsSchema = z.object({ tickets: z.number().refine(Number.isInteger).min(1) });

/** Returns the ticket count of a booking request, or throws INVALID_TICKET_COUNT. */
export function parseTicketCount(body: unknown): number {
  const result = bookTicketsSchema.safeParse(body);
  if (!result.success) {
    throw new ValidationError(TICKETS_RULE, {
      code: 'INVALID_TICKET_COUNT',
      details: [{ field: 'tickets', message: TICKETS_RULE }],
    });
  }
  return result.data.tickets;
}
