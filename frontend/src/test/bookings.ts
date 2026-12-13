import type { Booking, MyBooking } from '../bookings/booking';
import { jazzNight } from './events';

export const jazzBooking: Booking = {
  id: 'b1',
  eventId: 'e1',
  tickets: 2,
  totalPrice: 999,
  status: 'CONFIRMED',
  bookedAt: '2029-12-01T10:00:00.000Z',
};

export const myJazzBooking: MyBooking = { ...jazzBooking, event: jazzNight, canCancel: true };
