import type { Booking, BookingWithEvent } from '../../src/domain/booking';
import type { BookingRepository, BookingRequest } from '../../src/domain/bookingRepository';
import type { InMemoryEventRepository } from './eventFakes';

export class InMemoryBookingRepository implements BookingRepository {
  readonly bookings: Booking[] = [];

  constructor(private readonly events: InMemoryEventRepository) {}

  async create(request: BookingRequest): Promise<Booking | null> {
    const event = await this.events.findById(request.eventId);
    if (!event || event.startsAt <= request.bookedAt) return null;
    if (event.seatsAvailable < request.tickets) return null;

    event.seatsAvailable -= request.tickets;
    const booking: Booking = {
      id: `booking-${this.bookings.length + 1}`,
      ...request,
      totalPrice: event.price * request.tickets,
      status: 'CONFIRMED',
    };
    this.bookings.push(booking);
    return booking;
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const own = this.bookings.filter((booking) => booking.userId === userId);
    return Promise.all(own.map((booking) => this.withEvent(booking)));
  }

  private async withEvent(booking: Booking): Promise<BookingWithEvent> {
    const event = await this.events.findById(booking.eventId);
    if (!event) throw new Error('No such event');
    return { ...booking, event };
  }
}
