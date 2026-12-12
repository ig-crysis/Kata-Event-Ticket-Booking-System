import type { EventRepository, NewEvent } from '../src/domain/eventRepository';

/** Sample events for manual testing and the UI tests, with dates relative to now. */
export function demoEvents(_now: Date): NewEvent[] {
  throw new Error('Not implemented');
}

/** Returns how many events were added. */
export async function seedDemoEvents(_events: EventRepository, _now: Date): Promise<number> {
  throw new Error('Not implemented');
}
