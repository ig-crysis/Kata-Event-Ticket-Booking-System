import type { Booking, Prisma } from '@prisma/client';
import request from 'supertest';

import type { Role } from '../../src/domain/user';
import { JwtTokenService } from '../../src/lib/jwtTokenService';
import { now } from './eventListing';
import { FixedClock } from './fixedClock';
import { createTestApp, testJwt } from './testApp';
import { prisma } from './testDatabase';

const clock = new FixedClock(now);
const tokens = new JwtTokenService(testJwt, clock);

/** Stores a user and returns calls to the API as that user, with the app's clock stopped at `now`. */
export async function logInAs(name: string, role: Role = 'USER') {
  const { id } = await prisma.user.create({
    data: { name, email: `${name.toLowerCase()}@example.com`, passwordHash: 'unused', role },
  });
  const authorization = `Bearer ${tokens.issue({ userId: id, role })}`;
  const app = createTestApp(clock);
  const send = (method: 'get' | 'post' | 'put' | 'delete', path: string, body?: object) =>
    request(app)[method](`/api${path}`).set('Authorization', authorization).send(body);

  return {
    id,
    send,
    myBookings: () => send('get', '/bookings/me'),
    cancel: (bookingId: string) => send('post', `/bookings/${bookingId}/cancel`),
    book: (eventId: string, tickets: unknown) =>
      send('post', `/events/${eventId}/book`, { tickets }),
  };
}

export async function seatsOf(eventId: string): Promise<number> {
  const event = await prisma.event.findUniqueOrThrow({ where: { id: eventId } });
  return event.seatsAvailable;
}

/** Stores a booking directly, for states that the API cannot create at `now`. */
export async function storeBooking(
  userId: string,
  eventId: string,
  fields: Partial<Prisma.BookingUncheckedCreateInput> = {},
): Promise<Booking> {
  return prisma.booking.create({
    data: { userId, eventId, tickets: 1, totalPrice: 100, bookedAt: now, ...fields },
  });
}
