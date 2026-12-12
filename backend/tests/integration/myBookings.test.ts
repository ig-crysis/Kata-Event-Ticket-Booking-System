import request from 'supertest';

import { logInAs, storeBooking } from '../helpers/bookingApi';
import { storeEvent } from '../helpers/eventListing';
import { createTestApp } from '../helpers/testApp';
import { prisma } from '../helpers/testDatabase';

describe('GET /api/bookings/me', () => {
  let asha: Awaited<ReturnType<typeof logInAs>>;

  beforeEach(async () => {
    asha = await logInAs('Asha');
  });

  it('returns an empty list when the user has no bookings', async () => {
    const response = await asha.myBookings();

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('returns a booking with its event and whether it can be cancelled', async () => {
    const event = await storeEvent('JAZZ', { name: 'Jazz Night', price: '12.50' });
    const booked = await asha.book(event.id, 2);

    const response = await asha.myBookings();

    expect(response.body).toEqual([
      {
        ...booked.body,
        canCancel: true,
        event: {
          id: event.id,
          code: 'JAZZ',
          name: 'Jazz Night',
          venue: 'Town Hall',
          category: 'OTHER',
          startsAt: '2030-06-01T19:00:00.000Z',
          price: 12.5,
        },
      },
    ]);
  });

  it('keeps the paid total when the event price changes later', async () => {
    const event = await storeEvent('JAZZ', { price: 100 });
    await asha.book(event.id, 2);
    await prisma.event.update({ where: { id: event.id }, data: { price: 300 } });

    const [booking] = (await asha.myBookings()).body;

    expect(booking.totalPrice).toBe(200);
    expect(booking.event.price).toBe(300);
  });

  it('returns confirmed and cancelled bookings, newest first, past events included', async () => {
    const future = await storeEvent('FUTURE');
    const past = await storeEvent('PAST', { startsAt: '2029-12-31T00:00:00.000Z' });
    const middle = await storeBooking(asha.id, future.id, {
      bookedAt: '2029-12-02T00:00:00.000Z',
      status: 'CANCELLED',
      cancelledAt: '2029-12-04T00:00:00.000Z',
    });
    const newest = await storeBooking(asha.id, future.id, { bookedAt: '2029-12-03T00:00:00.000Z' });
    const oldest = await storeBooking(asha.id, past.id, { bookedAt: '2029-12-01T00:00:00.000Z' });

    const response = await asha.myBookings();

    expect(response.body).toMatchObject([
      { id: newest.id, status: 'CONFIRMED', canCancel: true },
      {
        id: middle.id,
        status: 'CANCELLED',
        cancelledAt: '2029-12-04T00:00:00.000Z',
        canCancel: false,
      },
      { id: oldest.id, status: 'CONFIRMED', canCancel: false },
    ]);
  });

  it('never shows the bookings of another user, not even to an admin', async () => {
    const event = await storeEvent('JAZZ');
    const ravi = await logInAs('Ravi');
    const admin = await logInAs('Admin', 'ADMIN');
    await ravi.book(event.id, 1);
    const own = await asha.book(event.id, 1);

    const bookings = (await asha.myBookings()).body;

    expect(bookings.map((booking: { id: string }) => booking.id)).toEqual([own.body.id]);
    expect((await admin.myBookings()).body).toEqual([]);
  });

  it('answers 401 when nobody is logged in', async () => {
    const response = await request(createTestApp()).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});
