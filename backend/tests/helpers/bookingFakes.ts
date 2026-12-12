import type { Booking } from '../../src/domain/booking';
import type { BookingRepository, BookingRequest } from '../../src/domain/bookingRepository';
import type { InMemoryEventRepository } from './eventFakes';

export class InMemoryBookingRepository implements BookingRepository {
  readonly bookings: Booking[] = [];

  constructor(private readonly events: InMemoryEventRepository) {}

  async create(request: BookingRequest): Promise<Booking> {
    const event = await this.events.findById(request.eventId);
    if (!event) throw new Error('No such event');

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
}
