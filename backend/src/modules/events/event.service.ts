import type { Clock } from '../../domain/clock';
import type { Event } from '../../domain/event';
import { normaliseEventCode } from '../../domain/eventCode';
import { EventNotFoundError } from '../../domain/eventNotFoundError';
import type {
  EventChanges,
  EventFilters,
  EventRepository,
  NewEvent,
} from '../../domain/eventRepository';
import { SeatsChangedError } from '../../domain/seatsChangedError';
import { ValidationError } from '../../errors/AppError';

export type CreateEventInput = Omit<NewEvent, 'description'> & { description?: string | null };

export interface UpdateEventInput extends EventChanges {
  /** The seats that the admin saw. Needed to change seatsAvailable, otherwise ignored. */
  expectedSeatsAvailable?: number;
}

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
    if (!event) throw new EventNotFoundError();
    return event;
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.findStartingAfter(this.clock.now());
  }

  /** Like listUpcoming, narrowed down by the filters. */
  search(filters: EventFilters): Promise<Event[]> {
    return this.events.findStartingAfter(this.clock.now(), filters);
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const { expectedSeatsAvailable, ...changes } = input;
    if (changes.startsAt) this.assertStartsInFuture(changes.startsAt);

    const code = changes.code === undefined ? undefined : normaliseEventCode(changes.code);
    const expectedSeats = changes.seatsAvailable === undefined ? undefined : expectedSeatsAvailable;
    const event = await this.events.update(id, { ...changes, code }, expectedSeats);
    if (event) return event;

    const { seatsAvailable } = await this.getById(id);
    throw new SeatsChangedError(seatsAvailable);
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const event = await this.events.addSeats(id, seats);
    if (!event) throw new EventNotFoundError();
    return event;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.events.delete(id);
    if (!deleted) throw new EventNotFoundError();
  }

  private assertStartsInFuture(startsAt: Date): void {
    if (startsAt <= this.clock.now()) {
      throw new ValidationError('Some fields are not valid', {
        details: [{ field: 'startsAt', message: 'Start must be in the future' }],
      });
    }
  }
}
