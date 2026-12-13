import type { TicketEvent } from '../events/event';

/** A booking as the API sends it. */
export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  /** What was paid for all tickets. It never changes. */
  totalPrice: number;
  status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string;
  cancelledAt?: string;
}

/** A booking in the list of the person, with the event as it is now. */
export interface MyBooking extends Booking {
  event: Omit<TicketEvent, 'seatsAvailable' | 'description'>;
  /** True while the booking is confirmed and the event has not started. */
  canCancel: boolean;
}
