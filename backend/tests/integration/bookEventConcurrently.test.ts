import { PrismaClient } from '@prisma/client';

import { PrismaBookingRepository } from '../../src/modules/bookings/booking.repository';
import { logInAs, seatsOf } from '../helpers/bookingApi';
import { storeEvent } from '../helpers/eventListing';
import { prisma } from '../helpers/testDatabase';
import { testDatabaseUrl } from '../helpers/testDatabaseUrl';

describe('parallel booking requests', () => {
  const ticketsBooked = async (eventId: string) => {
    const { _sum } = await prisma.booking.aggregate({
      where: { eventId },
      _sum: { tickets: true },
    });
    return _sum.tickets;
  };

  const countByStatus = (responses: { status: number }[], status: number) =>
    responses.filter((response) => response.status === status).length;

  it('sell the last seats once: 20 users, 5 seats', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 5 });
    const users = await Promise.all(Array.from({ length: 20 }, (_, i) => logInAs(`User${i}`)));

    const responses = await Promise.all(users.map((user) => user.book(event.id, 1)));

    expect(await ticketsBooked(event.id)).toBe(5);
    expect(await seatsOf(event.id)).toBe(0);
    expect(countByStatus(responses, 201)).toBe(5);
    expect(countByStatus(responses, 409)).toBe(15);
  });

  it('never split a booking: 10 requests for 3 tickets, 10 seats', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const asha = await logInAs('Asha');

    const responses = await Promise.all(Array.from({ length: 10 }, () => asha.book(event.id, 3)));

    expect(await ticketsBooked(event.id)).toBe(9);
    expect(await seatsOf(event.id)).toBe(1);
    expect(countByStatus(responses, 201)).toBe(3);
    expect(countByStatus(responses, 409)).toBe(7);
  });

  it('count every sale when there are enough seats', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 100 });
    const asha = await logInAs('Asha');

    await Promise.all(Array.from({ length: 20 }, () => asha.book(event.id, 2)));

    expect(await ticketsBooked(event.id)).toBe(40);
    expect(await seatsOf(event.id)).toBe(60);
  });

  it('wait their turn when all database connections are busy', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 5 });
    const asha = await logInAs('Asha');
    const url = new URL(testDatabaseUrl());
    url.searchParams.set('connection_limit', '1');
    const busyDatabase = new PrismaClient({ datasourceUrl: url.toString() });

    try {
      const otherWork = busyDatabase.$transaction((tx) => tx.$executeRaw`SELECT pg_sleep(2.5)`);
      const booking = new PrismaBookingRepository(busyDatabase).create({
        userId: asha.id,
        eventId: event.id,
        tickets: 1,
        bookedAt: new Date('2030-01-01T12:00:00.000Z'),
      });

      await expect(booking).resolves.toMatchObject({ status: 'CONFIRMED' });
      await otherWork;
    } finally {
      await busyDatabase.$disconnect();
    }
  });
});
