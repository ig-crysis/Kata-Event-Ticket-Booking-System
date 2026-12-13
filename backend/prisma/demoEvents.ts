import type { PrismaClient } from '@prisma/client';

import type { NewEvent } from '../src/domain/eventRepository';

interface DemoEvent extends Omit<NewEvent, 'startsAt'> {
  daysFromNow: number;
  /** Start time such as "14:30". */
  timeUtc: string;
}

const DEMO_EVENTS: DemoEvent[] = [
  {
    code: 'DEMO-JAZZ',
    name: 'Midnight Jazz Sessions',
    venue: 'Blue Note Hall',
    category: 'CONCERT',
    daysFromNow: 3,
    timeUtc: '14:30',
    price: 799,
    seatsAvailable: 120,
    description: 'An evening of live jazz with four local bands.',
  },
  {
    code: 'DEMO-ROCK',
    name: 'Rock the Harbour',
    venue: 'Harbour Arena',
    category: 'CONCERT',
    daysFromNow: 14,
    timeUtc: '13:00',
    price: 1499.5,
    seatsAvailable: 2500,
    description: 'Open-air rock festival by the sea.',
  },
  {
    code: 'DEMO-ACOUSTIC',
    name: 'Acoustic Sundays',
    venue: 'Riverside Cafe',
    category: 'CONCERT',
    daysFromNow: 24,
    timeUtc: '12:00',
    price: 249,
    seatsAvailable: 8,
    description: 'A small unplugged set. Only a few seats left.',
  },
  {
    code: 'DEMO-TSCONF',
    name: 'TypeScript Summit',
    venue: 'City Convention Centre',
    category: 'CONFERENCE',
    daysFromNow: 30,
    timeUtc: '04:00',
    price: 4999,
    seatsAvailable: 400,
    description: 'Talks and workshops on large TypeScript projects.',
  },
  {
    code: 'DEMO-TDD',
    name: 'Test-Driven Development Day',
    venue: 'City Convention Centre',
    category: 'CONFERENCE',
    daysFromNow: 45,
    timeUtc: '04:30',
    price: 999.99,
    seatsAvailable: 80,
    description: 'A hands-on day of red, green and refactor.',
  },
  {
    code: 'DEMO-DERBY',
    name: 'City Derby',
    venue: 'National Stadium',
    category: 'SPORTS',
    daysFromNow: 7,
    timeUtc: '13:30',
    price: 599,
    seatsAvailable: 0,
    description: 'The biggest match of the season. Sold out.',
  },
  {
    code: 'DEMO-MARATHON',
    name: 'Sunrise Marathon',
    venue: 'Lakeside Park',
    category: 'SPORTS',
    daysFromNow: 60,
    timeUtc: '00:30',
    price: 0,
    seatsAvailable: 5000,
    description: 'Free entry for runners of every level.',
  },
  {
    code: 'DEMO-TENNIS',
    name: 'Open Tennis Finals',
    venue: 'Greenfield Courts',
    category: 'SPORTS',
    daysFromNow: 21,
    timeUtc: '10:00',
    price: 1200,
    seatsAvailable: 300,
    description: null,
  },
  {
    code: 'DEMO-HAMLET',
    name: 'Hamlet',
    venue: 'Old Town Theatre',
    category: 'THEATRE',
    daysFromNow: 10,
    timeUtc: '13:45',
    price: 650,
    seatsAvailable: 180,
    description: 'A modern staging of the classic tragedy.',
  },
  {
    code: 'DEMO-IMPROV',
    name: 'Improv Comedy Night',
    venue: 'Old Town Theatre',
    category: 'THEATRE',
    daysFromNow: 5,
    timeUtc: '15:00',
    price: 350,
    seatsAvailable: 60,
    description: 'No script, no plan, plenty of laughs.',
  },
  {
    code: 'DEMO-FOOD',
    name: 'Street Food Fair',
    venue: 'Lakeside Park',
    category: 'OTHER',
    daysFromNow: 35,
    timeUtc: '06:30',
    price: 99,
    seatsAvailable: 1000,
    description: 'Forty stalls from around the world.',
  },
  {
    code: 'DEMO-PAST',
    name: 'Last Month Gala',
    venue: 'Harbour Arena',
    category: 'OTHER',
    daysFromNow: -30,
    timeUtc: '14:00',
    price: 1999,
    seatsAvailable: 50,
    description: 'Already over, so it must not show up in lists.',
  },
];

/** Sample events for manual testing and the UI tests, with dates relative to now. */
export function demoEvents(now: Date): NewEvent[] {
  return DEMO_EVENTS.map(({ daysFromNow, timeUtc, ...event }) => {
    const day = new Date(now);
    day.setUTCDate(day.getUTCDate() + daysFromNow);
    return { ...event, startsAt: new Date(`${day.toISOString().slice(0, 10)}T${timeUtc}:00.000Z`) };
  });
}

/** Adds the events that are missing, and moves those that have started to a new date. */
export async function seedDemoEvents(
  prisma: PrismaClient,
  now: Date,
): Promise<{ added: number; moved: number }> {
  const events = demoEvents(now);
  const { count: added } = await prisma.event.createMany({ data: events, skipDuplicates: true });

  let moved = 0;
  for (const { code, startsAt } of events.filter((event) => event.startsAt > now)) {
    const { count } = await prisma.event.updateMany({
      where: { code, startsAt: { lte: now } },
      data: { startsAt },
    });
    moved += count;
  }
  return { added, moved };
}
