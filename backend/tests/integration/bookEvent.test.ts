import { randomUUID } from 'node:crypto';

import request from 'supertest';

import { logInAs, seatsOf } from '../helpers/bookingApi';
import { now, storeEvent } from '../helpers/eventListing';
import { createTestApp } from '../helpers/testApp';
import { prisma } from '../helpers/testDatabase';

describe('POST /api/events/:id/book', () => {
  let asha: Awaited<ReturnType<typeof logInAs>>;

  beforeEach(async () => {
    asha = await logInAs('Asha');
  });

  it('books the tickets and takes them from the available seats', async () => {
    const event = await storeEvent('JAZZ', { price: '499.50', seatsAvailable: 10 });

    const response = await asha.book(event.id, 3);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      eventId: event.id,
      userId: asha.id,
      tickets: 3,
      totalPrice: 1498.5,
      status: 'CONFIRMED',
      bookedAt: now,
    });
    expect(await seatsOf(event.id)).toBe(7);
    expect(await prisma.booking.findMany()).toMatchObject([
      { id: response.body.id, userId: asha.id, eventId: event.id, tickets: 3, cancelledAt: null },
    ]);
  });

  it('can book the very last seats', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 2 });

    expect((await asha.book(event.id, 2)).status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it.each([
    ['0.10', 3, 0.3],
    ['19.99', 7, 139.93],
    ['0.00', 4, 0],
  ])('calculates the total exactly: %s × %i', async (price, tickets, total) => {
    const event = await storeEvent('JAZZ', { price });

    const response = await asha.book(event.id, tickets);

    expect(response.body.totalPrice).toBe(total);
  });

  it('keeps the price of a booking when the event price changes later', async () => {
    const admin = await logInAs('Admin', 'ADMIN');
    const event = await storeEvent('JAZZ', { price: 100 });
    const before = await asha.book(event.id, 2);

    await admin.send('put', `/events/${event.id}`, { price: 300 });
    const after = await asha.book(event.id, 2);

    expect(before.body.totalPrice).toBe(200);
    expect(after.body.totalPrice).toBe(600);
    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: before.body.id } });
    expect(stored.totalPrice.toNumber()).toBe(200);
  });

  it('answers 401 when nobody is logged in', async () => {
    const response = await request(createTestApp())
      .post(`/api/events/${randomUUID()}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
  });
});
