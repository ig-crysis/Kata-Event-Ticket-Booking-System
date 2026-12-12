import type { Event } from '../../src/domain/event';
import type { EventChanges, EventRepository, NewEvent } from '../../src/domain/eventRepository';

export class InMemoryEventRepository implements EventRepository {
  readonly events: Event[] = [];

  async create(event: NewEvent): Promise<Event> {
    const created = { id: `event-${this.events.length + 1}`, ...event };
    this.events.push(created);
    return created;
  }

  async findById(id: string): Promise<Event | null> {
    return this.events.find((event) => event.id === id) ?? null;
  }

  async findStartingAfter(moment: Date): Promise<Event[]> {
    return this.events
      .filter((event) => event.startsAt > moment)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  }

  async update(id: string, changes: EventChanges, expectedSeats?: number): Promise<Event | null> {
    const event = await this.findById(id);
    if (!event) return null;
    if (expectedSeats !== undefined && event.seatsAvailable !== expectedSeats) return null;

    const given = Object.entries(changes).filter(([, value]) => value !== undefined);
    return Object.assign(event, Object.fromEntries(given));
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    const event = await this.findById(id);
    if (event) event.seatsAvailable += seats;
    return event;
  }

  async delete(id: string): Promise<boolean> {
    const index = this.events.findIndex((event) => event.id === id);
    if (index === -1) return false;
    this.events.splice(index, 1);
    return true;
  }
}
