import type { EventCategory } from '../src/domain/event';
import { EventCodeTakenError } from '../src/domain/eventCodeTakenError';
import type { EventRepository, NewEvent } from '../src/domain/eventRepository';

type DemoEvent = [
  code: string,
  name: string,
  venue: string,
  category: EventCategory,
  daysFromNow: number,
  startTimeUtc: [hours: number, minutes: number],
  price: number,
  seatsAvailable: number,
  description: string | null,
];

const DEMO_EVENTS: DemoEvent[] = [
  // prettier-ignore
  ['DEMO-JAZZ', 'Midnight Jazz Sessions', 'Blue Note Hall', 'CONCERT', 3, [14, 30], 799, 120, 'An evening of live jazz with four local bands.'],
  // prettier-ignore
  ['DEMO-ROCK', 'Rock the Harbour', 'Harbour Arena', 'CONCERT', 14, [13, 0], 1499.5, 2500, 'Open-air rock festival by the sea.'],
  // prettier-ignore
  ['DEMO-ACOUSTIC', 'Acoustic Sundays', 'Riverside Cafe', 'CONCERT', 24, [12, 0], 249, 8, 'A small unplugged set. Only a few seats left.'],
  // prettier-ignore
  ['DEMO-TSCONF', 'TypeScript Summit', 'City Convention Centre', 'CONFERENCE', 30, [4, 0], 4999, 400, 'Talks and workshops on large TypeScript projects.'],
  // prettier-ignore
  ['DEMO-TDD', 'Test-Driven Development Day', 'City Convention Centre', 'CONFERENCE', 45, [4, 30], 999.99, 80, 'A hands-on day of red, green and refactor.'],
  // prettier-ignore
  ['DEMO-DERBY', 'City Derby', 'National Stadium', 'SPORTS', 7, [13, 30], 599, 0, 'The biggest match of the season. Sold out.'],
  // prettier-ignore
  ['DEMO-MARATHON', 'Sunrise Marathon', 'Lakeside Park', 'SPORTS', 60, [0, 30], 0, 5000, 'Free entry for runners of every level.'],
  // prettier-ignore
  ['DEMO-TENNIS', 'Open Tennis Finals', 'Greenfield Courts', 'SPORTS', 21, [10, 0], 1200, 300, null],
  // prettier-ignore
  ['DEMO-HAMLET', 'Hamlet', 'Old Town Theatre', 'THEATRE', 10, [13, 45], 650, 180, 'A modern staging of the classic tragedy.'],
  // prettier-ignore
  ['DEMO-IMPROV', 'Improv Comedy Night', 'Old Town Theatre', 'THEATRE', 5, [15, 0], 350, 60, 'No script, no plan, plenty of laughs.'],
  // prettier-ignore
  ['DEMO-FOOD', 'Street Food Fair', 'Lakeside Park', 'OTHER', 35, [6, 30], 99, 1000, 'Forty stalls from around the world.'],
  // prettier-ignore
  ['DEMO-PAST', 'Last Month Gala', 'Harbour Arena', 'OTHER', -30, [14, 0], 1999, 50, 'Already over, so it must not show up in lists.'],
];

/** Sample events for manual testing and the UI tests, with dates relative to now. */
export function demoEvents(now: Date): NewEvent[] {
  return DEMO_EVENTS.map(
    ([code, name, venue, category, days, [hours, minutes], price, seatsAvailable, description]) => {
      const startsAt = new Date(now);
      startsAt.setUTCDate(startsAt.getUTCDate() + days);
      startsAt.setUTCHours(hours, minutes, 0, 0);
      return { code, name, venue, category, startsAt, price, seatsAvailable, description };
    },
  );
}

/** Adds the events that are missing and returns how many that were. Existing ones stay as they are. */
export async function seedDemoEvents(events: EventRepository, now: Date): Promise<number> {
  let added = 0;
  for (const event of demoEvents(now)) {
    try {
      await events.create(event);
      added += 1;
    } catch (error) {
      if (!(error instanceof EventCodeTakenError)) throw error;
    }
  }
  return added;
}
