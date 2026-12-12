import { randomUUID } from 'node:crypto';

import request from 'supertest';

import { logInAs, seatsOf, storeBooking } from '../helpers/bookingApi';
import { now, storeEvent } from '../helpers/eventListing';
import { createTestApp } from '../helpers/testApp';
import { prisma } from '../helpers/testDatabase';

describe('POST /api/bookings/:id/cancel refusals', () => {
  let asha: Awaited<ReturnType<typeof logInAs>>;

  beforeEach(async () => {
    asha = await logInAs('Asha');
  });

  const expectUnchanged = async (bookingId: string, eventId: string) => {
    expect(await seatsOf(eventId)).toBe(10);
    const booking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    expect(booking).toMatchObject({ status: 'CONFIRMED', cancelledAt: null });
  };

  it.each(['USER', 'ADMIN'] as const)('answers 403 to another %s', async (role) => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const booking = await storeBooking(asha.id, event.id);
    const other = await logInAs('Other', role);

    const response = await other.cancel(booking.id);

    expect(response.status).toBe(403);
    expect(response.body.error).toEqual({
      code: 'NOT_BOOKING_OWNER',
      message: 'You can only cancel your own bookings',
    });
    await expectUnchanged(booking.id, event.id);
  });

  it('answers 409 the second time and does not return the seats twice', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const booked = await asha.book(event.id, 3);
    await asha.cancel(booked.body.id);

    const response = await asha.cancel(booked.body.id);

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'BOOKING_ALREADY_CANCELLED',
      message: 'This booking is already cancelled',
    });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([
    ['starts right now', now],
    ['is in the past', '2029-12-31T00:00:00.000Z'],
  ])('answers 409 when the event %s', async (_description, startsAt) => {
    const event = await storeEvent('JAZZ', { startsAt, seatsAvailable: 10 });
    const booking = await storeBooking(asha.id, event.id);

    const response = await asha.cancel(booking.id);

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'EVENT_ALREADY_STARTED',
      message: 'This event has already started',
    });
    await expectUnchanged(booking.id, event.id);
  });

  it('answers 404 for an unknown booking and 400 for a malformed id', async () => {
    const unknown = await asha.cancel(randomUUID());
    const malformed = await asha.cancel('42');

    expect(unknown.status).toBe(404);
    expect(unknown.body.error).toEqual({ code: 'NOT_FOUND', message: 'Booking not found' });
    expect(malformed.status).toBe(400);
  });

  it('answers 401 when nobody is logged in', async () => {
    const response = await request(createTestApp()).post(`/api/bookings/${randomUUID()}/cancel`);

    expect(response.status).toBe(401);
  });

  it('answers 409 and changes nothing when the returned seats would not fit', async () => {
    const event = await storeEvent('HUGE', { seatsAvailable: 2_147_483_647 });
    const booking = await storeBooking(asha.id, event.id);

    const response = await asha.cancel(booking.id);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('TOO_MANY_SEATS');
    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(stored.status).toBe('CONFIRMED');
  });
});
