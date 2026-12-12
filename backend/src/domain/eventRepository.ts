import type { Event, EventCategory } from './event';

export type NewEvent = Omit<Event, 'id'>;

/** Fields that are missing or undefined keep their value. */
export type EventChanges = Partial<NewEvent>;

/** An event must match every filter that is given. Text filters match part of the text, in any case. */
export interface EventFilters {
  /** The name must contain each of these. */
  nameContains?: string[];
  venueContains?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface EventRepository {
  create(event: NewEvent): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  /** Events that start later than the given moment, soonest first. */
  findStartingAfter(moment: Date, filters?: EventFilters): Promise<Event[]>;
  /** Returns null when the event does not exist, or does not have the expected seats (if given). */
  update(id: string, changes: EventChanges, expectedSeats?: number): Promise<Event | null>;
  /** Returns null when the event does not exist. Throws TooManySeatsError above MAX_SEATS. */
  addSeats(id: string, seats: number): Promise<Event | null>;
  /**
   * Deletes the event and its cancelled bookings. Returns false when the event does not exist.
   * Throws EventHasBookingsError, and deletes nothing, when a booking is confirmed.
   */
  delete(id: string): Promise<boolean>;
}
