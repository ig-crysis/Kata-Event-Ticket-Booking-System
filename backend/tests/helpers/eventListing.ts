import type { Event, Prisma } from '@prisma/client';
import request from 'supertest';

import { JwtTokenService } from '../../src/lib/jwtTokenService';
import { FixedClock } from './fixedClock';
import { createTestApp, testJwt } from './testApp';
import { prisma } from './testDatabase';

/** "Now" in every listing and search test. */
export const now = '2030-01-01T12:00:00.000Z';

const clock = new FixedClock(now);
const token = new JwtTokenService(testJwt, clock).issue({
  userId: '5d0f7f0e-3c1c-4f0a-9d8e-0a4a3c1b2d10',
  role: 'USER',
});

/** Reads an events URL as a logged-in user, with the app's clock stopped at `now`. */
export function readEvents(path = '') {
  return request(createTestApp(clock))
    .get(`/api/events${path}`)
    .set('Authorization', `Bearer ${token}`);
}

/** Stores an event directly, because the API refuses events in the past. */
export async function storeEvent(
  code: string,
  fields: Partial<Prisma.EventCreateInput> = {},
): Promise<Event> {
  return prisma.event.create({
    data: {
      code,
      name: 'Some Event',
      venue: 'Town Hall',
      category: 'OTHER',
      startsAt: '2030-06-01T19:00:00.000Z',
      price: 100,
      seatsAvailable: 10,
      ...fields,
    },
  });
}

export const codesOf = (response: { body: { code: string }[] }) =>
  response.body.map((event) => event.code);
