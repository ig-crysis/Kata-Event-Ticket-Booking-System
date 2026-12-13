import request from 'supertest';

import { demoEvents, seedDemoEvents } from '../../prisma/demoEvents';
import { DEMO_USER, seedDemoUser } from '../../prisma/demoUser';
import { eventCategories } from '../../src/domain/event';
import { BcryptPasswordHasher } from '../../src/lib/bcryptPasswordHasher';
import { PrismaUserRepository } from '../../src/modules/auth/user.repository';
import { createEventSchema } from '../../src/modules/events/event.schemas';
import { createTestApp } from '../helpers/testApp';
import { prisma } from '../helpers/testDatabase';

const now = new Date('2030-01-01T12:00:00.000Z');

describe('demo events', () => {
  const seed = () => seedDemoEvents(prisma, now);

  it('are 12 varied events: every category, one sold out, one in the past', () => {
    const events = demoEvents(now);

    expect(events).toHaveLength(12);
    expect(new Set(events.map((event) => event.category))).toEqual(new Set(eventCategories));
    expect(new Set(events.map((event) => event.venue)).size).toBeGreaterThanOrEqual(6);
    expect(new Set(events.map((event) => event.price)).size).toBeGreaterThanOrEqual(8);
    expect(events.filter((event) => event.seatsAvailable === 0)).toHaveLength(1);
    expect(events.filter((event) => event.startsAt <= now)).toHaveLength(1);
  });

  it('follow the same field rules as events made through the API', () => {
    for (const event of demoEvents(now)) {
      const input = { ...event, startsAt: event.startsAt.toISOString() };
      expect(createEventSchema.parse(input)).toEqual(event);
      expect(event.code).toBe(event.code.toUpperCase());
    }
  });

  const storedEvent = (code: string) => prisma.event.findUniqueOrThrow({ where: { code } });

  it('are added once, and a second run leaves changed events alone', async () => {
    await expect(seed()).resolves.toEqual({ added: 12, moved: 0 });
    await prisma.event.update({ where: { code: 'DEMO-JAZZ' }, data: { seatsAvailable: 1 } });

    await expect(seed()).resolves.toEqual({ added: 0, moved: 0 });

    expect(await prisma.event.count()).toBe(12);
    expect((await storedEvent('DEMO-JAZZ')).seatsAvailable).toBe(1);
  });

  it('get a new date when they have started, so that the demo never runs out of events', async () => {
    await seed();
    await prisma.event.update({ where: { code: 'DEMO-JAZZ' }, data: { seatsAvailable: 1 } });
    const other = await prisma.event.create({
      data: { ...demoEvents(now)[0]!, code: 'REAL-EVENT' },
    });
    const past = await storedEvent('DEMO-PAST');
    const rock = await storedEvent('DEMO-ROCK');

    // JAZZ is on day 3, IMPROV on day 5, DERBY on day 7 and HAMLET on day 10.
    const later = new Date('2030-01-09T12:00:00.000Z');
    await expect(seedDemoEvents(prisma, later)).resolves.toEqual({ added: 0, moved: 3 });

    expect(await storedEvent('DEMO-JAZZ')).toMatchObject({
      startsAt: new Date('2030-01-12T14:30:00.000Z'),
      seatsAvailable: 1,
    });
    expect(await storedEvent('DEMO-ROCK')).toEqual(rock);
    expect(await storedEvent('DEMO-PAST')).toEqual(past);
    expect(await storedEvent('REAL-EVENT')).toEqual(other);
  });
});

describe('demo user', () => {
  const users = new PrismaUserRepository(prisma);
  const seed = () => seedDemoUser(users, new BcryptPasswordHasher(4));

  it('is a regular user who can log in, also after a second run', async () => {
    await expect(seed()).resolves.toBe('created');
    await expect(seed()).resolves.toBe('already exists');

    const response = await request(createTestApp()).post('/api/auth/login').send(DEMO_USER);
    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ email: 'demo@example.com', role: 'USER' });
  });
});
