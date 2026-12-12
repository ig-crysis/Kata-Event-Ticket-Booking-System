import { randomUUID } from 'node:crypto';

import { logInAs, seatsOf } from '../helpers/bookingApi';
import { now, storeEvent } from '../helpers/eventListing';
import { prisma } from '../helpers/testDatabase';

describe('POST /api/events/:id/book refusals', () => {
  let asha: Awaited<ReturnType<typeof logInAs>>;

  beforeEach(async () => {
    asha = await logInAs('Asha');
  });

  it.each([
    [
      'more tickets than seats',
      { seatsAvailable: 4 },
      5,
      'INSUFFICIENT_SEATS',
      'Only 4 seats are available',
    ],
    [
      'two tickets for one seat',
      { seatsAvailable: 1 },
      2,
      'INSUFFICIENT_SEATS',
      'Only 1 seat is available',
    ],
    [
      'more tickets than the database can count',
      { seatsAvailable: 4 },
      3_000_000_000,
      'INSUFFICIENT_SEATS',
      'Only 4 seats are available',
    ],
    ['a sold-out event', { seatsAvailable: 0 }, 1, 'SOLD_OUT', 'This event is sold out'],
    [
      'an event that starts right now',
      { startsAt: now },
      1,
      'EVENT_ALREADY_STARTED',
      'This event has already started',
    ],
    [
      'an event in the past',
      { startsAt: '2029-12-31T00:00:00.000Z' },
      1,
      'EVENT_ALREADY_STARTED',
      'This event has already started',
    ],
  ])('answers 409 for %s', async (_description, fields, tickets, code, message) => {
    const event = await storeEvent('JAZZ', fields);

    const response = await asha.book(event.id, tickets);

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({ code, message });
    expect(await seatsOf(event.id)).toBe(event.seatsAvailable);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('answers 404 for an unknown event and 400 for a malformed id', async () => {
    const unknown = await asha.book(randomUUID(), 1);
    const malformed = await asha.book('42', 1);

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(malformed.status).toBe(400);
  });
});
