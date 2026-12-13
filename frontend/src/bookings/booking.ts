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
