import type { Event } from '../../src/domain/event';
import { BookingService } from '../../src/modules/bookings/booking.service';
import { InMemoryBookingRepository } from '../helpers/bookingFakes';
import { InMemoryEventRepository } from '../helpers/eventFakes';
import { FixedClock } from '../helpers/fixedClock';

describe('BookingService', () => {
  const now = '2030-01-01T12:00:00.000Z';
  let clock: FixedClock;
  let bookings: InMemoryBookingRepository;
  let service: BookingService;
  let event: Event;

  beforeEach(async () => {
    clock = new FixedClock(now);
    const events = new InMemoryEventRepository();
    event = await events.create({
      code: 'JAZZ',
      name: 'Jazz Night',
      venue: 'Town Hall',
      category: 'CONCERT',
      startsAt: new Date('2030-06-01T19:30:00.000Z'),
      price: 250,
      seatsAvailable: 5,
      description: null,
    });
    bookings = new InMemoryBookingRepository(events);
    service = new BookingService(bookings, clock);
  });

  const book = (tickets: number, eventId = event.id) =>
    service.book({ userId: 'user-1', eventId, tickets });

  describe('book', () => {
    it('confirms the booking at the current time and takes the seats', async () => {
      await expect(book(2)).resolves.toEqual({
        id: 'booking-1',
        userId: 'user-1',
        eventId: event.id,
        tickets: 2,
        totalPrice: 500,
        status: 'CONFIRMED',
        bookedAt: new Date(now),
      });
      expect(event.seatsAvailable).toBe(3);
    });
  });
});
