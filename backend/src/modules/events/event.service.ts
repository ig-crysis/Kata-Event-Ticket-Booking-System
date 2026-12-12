import type { Clock } from '../../domain/clock';
import type { Event } from '../../domain/event';
import { normaliseEventCode } from '../../domain/eventCode';
import type { EventRepository, NewEvent } from '../../domain/eventRepository';

export type CreateEventInput = Omit<NewEvent, 'description'> & { description?: string | null };

export class EventService {
  constructor(
    private readonly events: EventRepository,
    _clock: Clock,
  ) {}

  create(input: CreateEventInput): Promise<Event> {
    return this.events.create({
      ...input,
      code: normaliseEventCode(input.code),
      description: input.description ?? null,
    });
  }
}
