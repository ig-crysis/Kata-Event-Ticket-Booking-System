import { randomUUID } from 'node:crypto';

import { logInAs } from '../helpers/bookingApi';
import { callEvents, jazzNight } from '../helpers/eventApi';
import { storeEvent } from '../helpers/eventListing';
import { prisma } from '../helpers/testDatabase';

describe('DELETE /api/events/:id', () => {
  let id: string;

  beforeEach(async () => {
    id = (await callEvents('post', '', jazzNight)).body.id;
  });

  it('answers 204, after which the event is gone and others remain', async () => {
    const other = await callEvents('post', '', { ...jazzNight, code: 'BLUES-1' });

    const response = await callEvents('delete', `/${id}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect((await callEvents('get', `/${id}`)).status).toBe(404);
    expect((await callEvents('get', `/${other.body.id}`)).status).toBe(200);
  });

  it('answers 404 when the event is already gone or never existed', async () => {
    await callEvents('delete', `/${id}`);

    expect((await callEvents('delete', `/${id}`)).status).toBe(404);
    expect((await callEvents('delete', `/${randomUUID()}`)).status).toBe(404);
  });

  it('answers 400 for a malformed id', async () => {
    expect((await callEvents('delete', '/42')).status).toBe(400);
  });

  it.each([
    ['nobody is logged in', null, 401],
    ['a regular user is logged in', 'USER' as const, 403],
  ])('deletes nothing when %s', async (_description, role, status) => {
    const response = await callEvents('delete', `/${id}`, undefined, role);

    expect(response.status).toBe(status);
    expect(await prisma.event.count()).toBe(1);
  });

  describe('with bookings', () => {
    const storeBooking = async (status: 'CONFIRMED' | 'CANCELLED') => {
      const { id: userId } = await logInAs(`User${await prisma.user.count()}`);
      const bookedAt = new Date('2030-01-01T12:00:00.000Z');
      const cancelledAt = status === 'CANCELLED' ? bookedAt : null;
      await prisma.booking.create({
        data: { userId, eventId: id, tickets: 1, totalPrice: 1, status, bookedAt, cancelledAt },
      });
    };

    it('answers 409 and deletes nothing when a booking is confirmed', async () => {
      await storeBooking('CANCELLED');
      await storeBooking('CONFIRMED');

      const response = await callEvents('delete', `/${id}`);

      expect(response.status).toBe(409);
      expect(response.body.error).toEqual({
        code: 'EVENT_HAS_BOOKINGS',
        message: 'This event has confirmed bookings, so it cannot be deleted',
      });
      expect(await prisma.event.count()).toBe(1);
      expect(await prisma.booking.count()).toBe(2);
    });

    it('deletes the event together with its bookings when all are cancelled', async () => {
      await storeBooking('CANCELLED');
      await storeBooking('CANCELLED');

      const response = await callEvents('delete', `/${id}`);

      expect(response.status).toBe(204);
      expect(await prisma.event.count()).toBe(0);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('keeps the cancelled bookings of other events', async () => {
      await storeBooking('CANCELLED');
      const other = await callEvents('post', '', { ...jazzNight, code: 'BLUES-1' });

      await callEvents('delete', `/${other.body.id}`);

      expect(await prisma.booking.count()).toBe(1);
    });

    it('never loses a booking that is made during the deletion', async () => {
      const asha = await logInAs('Asha');

      for (let round = 0; round < 10; round += 1) {
        const event = await storeEvent(`ROUND-${round}`);
        const [booked, deleted] = await Promise.all([
          asha.book(event.id, 1),
          callEvents('delete', `/${event.id}`),
        ]);

        const outcome = [booked.status, deleted.status];
        expect([
          [201, 409],
          [404, 204],
        ]).toContainEqual(outcome);
      }
    });
  });
});
