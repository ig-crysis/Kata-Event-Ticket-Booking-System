import type { Booking } from '../../domain/booking';
import type { BookingRepository } from '../../domain/bookingRepository';
import type { Clock } from '../../domain/clock';

export interface BookInput {
  userId: string;
  eventId: string;
  tickets: number;
}

export class BookingService {
  constructor(_bookings: BookingRepository, _clock: Clock) {}

  async book(_input: BookInput): Promise<Booking> {
    throw new Error('Not implemented');
  }
}
