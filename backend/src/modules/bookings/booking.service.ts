import type { Booking } from '../../domain/booking';
import type { BookingRepository } from '../../domain/bookingRepository';
import type { Clock } from '../../domain/clock';
import type { EventRepository } from '../../domain/eventRepository';

export interface BookInput {
  userId: string;
  eventId: string;
  tickets: number;
}

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    _events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async book(input: BookInput): Promise<Booking> {
    const booking = await this.bookings.create({ ...input, bookedAt: this.clock.now() });
    if (!booking) throw new Error('Not implemented');
    return booking;
  }
}
