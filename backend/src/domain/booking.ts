import type { Event } from './event';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** The event price at booking time multiplied by the tickets. Never recalculated. */
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  /** Only set on a cancelled booking. */
  cancelledAt?: Date;
}

export type EventSummary = Pick<
  Event,
  'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'price'
>;

export interface BookingWithEvent extends Booking {
  /** The event as it is now, so its price can differ from the price that was paid. */
  event: EventSummary;
}
