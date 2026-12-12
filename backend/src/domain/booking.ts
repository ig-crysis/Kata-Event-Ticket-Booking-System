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
