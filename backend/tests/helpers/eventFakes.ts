import type { Event } from '../../src/domain/event';
import type { EventRepository, NewEvent } from '../../src/domain/eventRepository';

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
}
