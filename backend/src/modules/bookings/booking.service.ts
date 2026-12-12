import type { Booking } from '../../domain/booking';
import type { BookingRepository } from '../../domain/bookingRepository';
import type { Clock } from '../../domain/clock';

export interface BookInput {
  userId: string;
  eventId: string;
  tickets: number;
}

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  book(input: BookInput): Promise<Booking> {
    return this.bookings.create({ ...input, bookedAt: this.clock.now() });
  }
}
