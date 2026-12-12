import type { Booking } from '../../domain/booking';
import {
  EventAlreadyStartedError,
  InsufficientSeatsError,
  SoldOutError,
} from '../../domain/bookingErrors';
import type { BookingRepository } from '../../domain/bookingRepository';
import type { Clock } from '../../domain/clock';
import { EventNotFoundError } from '../../domain/eventNotFoundError';
import type { EventRepository } from '../../domain/eventRepository';
import type { AppError } from '../../errors/AppError';

export interface BookInput {
  userId: string;
  eventId: string;
  tickets: number;
}

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async book(input: BookInput): Promise<Booking> {
    const now = this.clock.now();
    const booking = await this.bookings.create({ ...input, bookedAt: now });
    if (booking) return booking;

    const reason = await this.reasonForRefusal(input, now);
    if (reason) throw reason;
    return this.book(input); // Seats became free in the meantime.
  }

  private async reasonForRefusal(
    { eventId, tickets }: BookInput,
    now: Date,
  ): Promise<AppError | null> {
    const event = await this.events.findById(eventId);
    if (!event) return new EventNotFoundError();
    if (event.startsAt <= now) return new EventAlreadyStartedError();
    if (event.seatsAvailable === 0) return new SoldOutError();
    if (event.seatsAvailable < tickets) return new InsufficientSeatsError(event.seatsAvailable);
    return null;
  }
}
