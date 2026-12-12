import type { Booking, BookingWithEvent } from './booking';

export interface BookingRequest {
  userId: string;
  eventId: string;
  tickets: number;
  bookedAt: Date;
}

export interface BookingRepository {
  /**
   * Stores a confirmed booking and takes its tickets from the event's seats, both or neither.
   * Returns null when the event does not exist, has started by `bookedAt` or has too few seats.
   * Throws TotalPriceTooHighError when the total cannot be stored.
   */
  create(request: BookingRequest): Promise<Booking | null>;
  /** All bookings of the user, newest first. */
  findByUser(userId: string): Promise<BookingWithEvent[]>;
  findById(id: string): Promise<BookingWithEvent | null>;
  /**
   * Marks the booking as cancelled and returns its tickets to the event, both or neither.
   * Returns null when it is not a confirmed booking, or its event has started by `cancelledAt`.
   * Throws TooManySeatsError when the event cannot hold the returned seats.
   */
  cancel(id: string, cancelledAt: Date): Promise<Booking | null>;
}
