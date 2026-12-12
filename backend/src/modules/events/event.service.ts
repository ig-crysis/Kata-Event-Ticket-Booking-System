import type { Event } from '../../domain/event';
import type { EventRepository, NewEvent } from '../../domain/eventRepository';

export type CreateEventInput = Omit<NewEvent, 'description'> & { description?: string | null };

export class EventService {
  constructor(_events: EventRepository) {}

  async create(_input: CreateEventInput): Promise<Event> {
    throw new Error('Not implemented');
  }
}
