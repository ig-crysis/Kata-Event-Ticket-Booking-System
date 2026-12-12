import type { Booking } from './booking';

export interface BookingRequest {
  userId: string;
  eventId: string;
  tickets: number;
  bookedAt: Date;
}

export interface BookingRepository {
  /** Stores a confirmed booking and takes its tickets from the event's seats, both or neither. */
  create(request: BookingRequest): Promise<Booking>;
}
