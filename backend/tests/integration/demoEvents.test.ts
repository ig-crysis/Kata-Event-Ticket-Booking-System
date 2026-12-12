import { demoEvents, seedDemoEvents } from '../../prisma/demoEvents';
import { eventCategories } from '../../src/domain/event';
import { PrismaEventRepository } from '../../src/modules/events/event.repository';
import { createEventSchema } from '../../src/modules/events/event.schemas';
import { prisma } from '../helpers/testDatabase';

const now = new Date('2030-01-01T12:00:00.000Z');

describe('demo events', () => {
  const seed = () => seedDemoEvents(new PrismaEventRepository(prisma), now);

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

  it('are added once, and a second run leaves changed events alone', async () => {
    await expect(seed()).resolves.toBe(12);
    const [first] = demoEvents(now);
    await prisma.event.update({ where: { code: first?.code }, data: { seatsAvailable: 1 } });

    await expect(seed()).resolves.toBe(0);

    expect(await prisma.event.count()).toBe(12);
    const stored = await prisma.event.findUniqueOrThrow({ where: { code: first?.code } });
    expect(stored.seatsAvailable).toBe(1);
  });
});
