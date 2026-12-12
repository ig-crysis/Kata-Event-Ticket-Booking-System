import { PrismaBookingRepository } from '../../src/modules/bookings/booking.repository';
import { logInAs, seatsOf, storeBooking } from '../helpers/bookingApi';
import { storeEvent } from '../helpers/eventListing';
import { prisma } from '../helpers/testDatabase';

describe('parallel cancellations', () => {
  const countByStatus = (responses: { status: number }[], status: number) =>
    responses.filter((response) => response.status === status).length;

  it.each([2, 10])('of one booking, %i at once: one succeeds, seats return once', async (times) => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const asha = await logInAs('Asha');
    const booked = await asha.book(event.id, 3);

    const responses = await Promise.all(
      Array.from({ length: times }, () => asha.cancel(booked.body.id)),
    );

    expect(await seatsOf(event.id)).toBe(10);
    expect(countByStatus(responses, 200)).toBe(1);
    const refused = responses.filter((response) => response.status === 409);
    expect(refused).toHaveLength(times - 1);
    for (const { body } of refused) expect(body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
  });

  it('and bookings of the same event are all counted', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 20 });
    const asha = await logInAs('Asha');
    const booked = await Promise.all(Array.from({ length: 10 }, () => asha.book(event.id, 1)));

    const responses = await Promise.all(
      booked.flatMap(({ body }) => [asha.cancel(body.id), asha.book(event.id, 1)]),
    );

    expect(countByStatus(responses, 200)).toBe(10);
    expect(countByStatus(responses, 201)).toBe(10);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('are refused by the database when the event has started by then', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const asha = await logInAs('Asha');
    const booking = await storeBooking(asha.id, event.id);

    const cancelled = await new PrismaBookingRepository(prisma).cancel(booking.id, event.startsAt);

    expect(cancelled).toBeNull();
    expect(await seatsOf(event.id)).toBe(10);
    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(stored.status).toBe('CONFIRMED');
  });
});
