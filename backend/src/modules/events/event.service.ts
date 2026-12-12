import type { Clock } from '../../domain/clock';
import type { Event } from '../../domain/event';
import { normaliseEventCode } from '../../domain/eventCode';
import type { EventRepository, NewEvent } from '../../domain/eventRepository';
import { NotFoundError, ValidationError } from '../../errors/AppError';

export type CreateEventInput = Omit<NewEvent, 'description'> & { description?: string | null };

export type UpdateEventInput = Partial<NewEvent>;

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async create(input: CreateEventInput): Promise<Event> {
    this.assertStartsInFuture(input.startsAt);

    return this.events.create({
      ...input,
      code: normaliseEventCode(input.code),
      description: input.description ?? null,
    });
  }

  async getById(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  async update(_id: string, _changes: UpdateEventInput): Promise<Event> {
    throw new Error('Not implemented');
  }

  private assertStartsInFuture(startsAt: Date): void {
    if (startsAt <= this.clock.now()) {
      throw new ValidationError('Some fields are not valid', {
        details: [{ field: 'startsAt', message: 'Start must be in the future' }],
      });
    }
  }
}
