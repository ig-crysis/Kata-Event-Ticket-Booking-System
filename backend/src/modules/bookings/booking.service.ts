import type { Booking, BookingWithEvent } from '../../domain/booking';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  EventAlreadyStartedError,
  InsufficientSeatsError,
  NotBookingOwnerError,
  SoldOutError,
} from '../../domain/bookingErrors';
import type { BookingRepository } from '../../domain/bookingRepository';
import type { Clock } from '../../domain/clock';
import { EventNotFoundError } from '../../domain/eventErrors';
import type { EventRepository } from '../../domain/eventRepository';
import type { AppError } from '../../errors/AppError';

export interface BookInput {
  userId: string;
  eventId: string;
  tickets: number;
}

export interface CancelInput {
  userId: string;
  bookingId: string;
}

export interface UserBooking extends BookingWithEvent {
  /** True while the booking is confirmed and the event has not started. */
  canCancel: boolean;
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

    const reason = await this.reasonNotToBook(input, now);
    if (reason) throw reason;
    return this.book(input); // Seats became free in the meantime.
  }

  async listForUser(userId: string): Promise<UserBooking[]> {
    const now = this.clock.now();
    const bookings = await this.bookings.findByUser(userId);
    return bookings.map((booking) => ({
      ...booking,
      canCancel: this.reasonNotToCancel(booking, now) === null,
    }));
  }

  async cancel({ userId, bookingId }: CancelInput): Promise<Booking> {
    const now = this.clock.now();
    const booking = await this.bookings.findById(bookingId);
    if (!booking) throw new BookingNotFoundError();
    if (booking.userId !== userId) throw new NotBookingOwnerError();
    const reason = this.reasonNotToCancel(booking, now);
    if (reason) throw reason;

    const cancelled = await this.bookings.cancel(bookingId, now);
    return cancelled ?? this.cancel({ userId, bookingId }); // It changed meanwhile: check again.
  }

  private reasonNotToCancel({ status, event }: BookingWithEvent, now: Date): AppError | null {
    if (status === 'CANCELLED') return new BookingAlreadyCancelledError();
    if (event.startsAt <= now) return new EventAlreadyStartedError();
    return null;
  }

  private async reasonNotToBook(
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
