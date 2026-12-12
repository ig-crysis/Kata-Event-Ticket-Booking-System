import { logInAs, seatsOf } from '../helpers/bookingApi';
import { storeEvent } from '../helpers/eventListing';
import { prisma } from '../helpers/testDatabase';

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
});
