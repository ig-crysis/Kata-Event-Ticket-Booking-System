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
    service = new BookingService(bookings, events, clock);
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

    it('is possible until the moment the event starts', async () => {
      clock.set('2030-06-01T19:29:59.999Z');
      await expect(book(1)).resolves.toMatchObject({ status: 'CONFIRMED' });

      clock.set('2030-06-01T19:30:00.000Z');
      await expect(book(1)).rejects.toMatchObject({ code: 'EVENT_ALREADY_STARTED' });
    });

    it('is refused when there are fewer seats than tickets', async () => {
      await expect(book(6)).rejects.toMatchObject({ code: 'INSUFFICIENT_SEATS' });
      expect(event.seatsAvailable).toBe(5);
    });

    it('is refused when the event is sold out', async () => {
      await book(5);
      await expect(book(1)).rejects.toMatchObject({ code: 'SOLD_OUT' });
    });

    it('reports a started event as started, even when it is sold out', async () => {
      await book(5);
      clock.set('2030-06-02T00:00:00.000Z');
      await expect(book(1)).rejects.toMatchObject({ code: 'EVENT_ALREADY_STARTED' });
    });

    it('is tried again when seats became free after the refusal', async () => {
      jest.spyOn(bookings, 'create').mockResolvedValueOnce(null);

      await expect(book(2)).resolves.toMatchObject({ status: 'CONFIRMED' });
    });

    it('is refused for an unknown event', async () => {
      await expect(book(1, 'event-99')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  describe('listForUser', () => {
    it('says a confirmed booking can be cancelled until the event starts', async () => {
      await book(1);

      clock.set('2030-06-01T19:29:59.999Z');
      await expect(service.listForUser('user-1')).resolves.toMatchObject([{ canCancel: true }]);

      clock.set('2030-06-01T19:30:00.000Z');
      await expect(service.listForUser('user-1')).resolves.toMatchObject([{ canCancel: false }]);
    });

    it('says a cancelled booking cannot be cancelled', async () => {
      const booking = await book(1);
      booking.status = 'CANCELLED';

      await expect(service.listForUser('user-1')).resolves.toMatchObject([{ canCancel: false }]);
    });
  });

  describe('cancel', () => {
    it('cancels the booking at the current time and returns the seats', async () => {
      const booking = await book(2);
      clock.set('2030-02-01T00:00:00.000Z');

      const cancelled = await service.cancel({ userId: 'user-1', bookingId: booking.id });

      expect(cancelled).toMatchObject({
        id: booking.id,
        status: 'CANCELLED',
        cancelledAt: new Date('2030-02-01T00:00:00.000Z'),
      });
      expect(event.seatsAvailable).toBe(5);
    });
  });

  describe('cancel rules', () => {
    const cancel = (bookingId: string, userId = 'user-1') => service.cancel({ userId, bookingId });

    it('allows cancelling until the moment the event starts', async () => {
      const first = await book(1);
      const second = await book(1);

      clock.set('2030-06-01T19:29:59.999Z');
      await expect(cancel(first.id)).resolves.toMatchObject({ status: 'CANCELLED' });

      clock.set('2030-06-01T19:30:00.000Z');
      await expect(cancel(second.id)).rejects.toMatchObject({ code: 'EVENT_ALREADY_STARTED' });
    });

    it('refuses anyone but the owner, whatever the state of the booking', async () => {
      const { id } = await book(1);
      await expect(cancel(id, 'user-2')).rejects.toMatchObject({ code: 'NOT_BOOKING_OWNER' });

      await cancel(id);
      await expect(cancel(id, 'user-2')).rejects.toMatchObject({ code: 'NOT_BOOKING_OWNER' });
    });

    it('reports a cancelled booking as cancelled, even after the start', async () => {
      const { id } = await book(1);
      await cancel(id);
      clock.set('2030-06-02T00:00:00.000Z');

      await expect(cancel(id)).rejects.toMatchObject({ code: 'BOOKING_ALREADY_CANCELLED' });
    });

    it('checks the rules again when the booking changed in the meantime', async () => {
      const { id } = await book(1);
      jest.spyOn(bookings, 'cancel').mockImplementationOnce(async () => {
        await bookings.cancel(id, clock.now());
        return null;
      });

      await expect(cancel(id)).rejects.toMatchObject({ code: 'BOOKING_ALREADY_CANCELLED' });
      expect(event.seatsAvailable).toBe(5);
    });

    it('refuses an unknown booking', async () => {
      await expect(cancel('booking-99')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });
  });
});
