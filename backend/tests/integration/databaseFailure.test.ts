import { PrismaClient } from '@prisma/client';
import request from 'supertest';

import { createApp } from '../../src/app';
import { createDependencies } from '../../src/dependencies';
import { AppError } from '../../src/errors/AppError';
import { SystemClock } from '../../src/lib/systemClock';
import { PrismaUserRepository } from '../../src/modules/auth/user.repository';
import { PrismaBookingRepository } from '../../src/modules/bookings/booking.repository';
import { PrismaEventRepository } from '../../src/modules/events/event.repository';
import { tokenFor } from '../helpers/eventApi';
import { testAppOptions, testJwt } from '../helpers/testApp';

const id = '5d0f7f0e-3c1c-4f0a-9d8e-0a4a3c1b2d10';

describe('when the database cannot be reached', () => {
  // Nothing listens on port 1.
  const unreachable = new PrismaClient({
    datasourceUrl: 'postgresql://secret-user:secret-pass@127.0.0.1:1/tickets?connect_timeout=1',
  });
  const events = new PrismaEventRepository(unreachable);
  const users = new PrismaUserRepository(unreachable);
  const bookings = new PrismaBookingRepository(unreachable);

  it('answers 500 without showing database details', async () => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const deps = createDependencies({
      prisma: unreachable,
      clock: new SystemClock(),
      jwt: testJwt,
    });

    const response = await request(createApp(deps, testAppOptions))
      .get('/api/events')
      .set('Authorization', `Bearer ${tokenFor('USER')}`);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });

  it.each<[string, () => Promise<unknown>]>([
    [
      'registering a user',
      () => users.create({ name: 'A', email: 'a@example.com', passwordHash: 'x', role: 'USER' }),
    ],
    [
      'creating an event',
      () =>
        events.create({
          code: 'JAZZ',
          name: 'Jazz',
          venue: 'Hall',
          category: 'OTHER',
          startsAt: new Date('2099-01-01'),
          price: 1,
          seatsAvailable: 1,
          description: null,
        }),
    ],
    ['updating an event', () => events.update(id, { name: 'Jazz' })],
    ['deleting an event', () => events.delete(id)],
    [
      'booking',
      () => bookings.create({ userId: id, eventId: id, tickets: 1, bookedAt: new Date() }),
    ],
  ])('does not mistake the failure for a broken rule when %s', async (_description, action) => {
    const error: unknown = await action().catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(AppError);
  });
});
