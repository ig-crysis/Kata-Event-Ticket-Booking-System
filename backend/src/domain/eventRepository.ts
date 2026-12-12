import type { Event } from './event';

export type NewEvent = Omit<Event, 'id'>;

/** Fields that are missing or undefined keep their value. */
export type EventChanges = Partial<NewEvent>;

export interface EventRepository {
  create(event: NewEvent): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  /** Events that start later than the given moment, soonest first. */
  findStartingAfter(moment: Date): Promise<Event[]>;
  /** Returns null when the event does not exist. */
  update(id: string, changes: EventChanges): Promise<Event | null>;
  /** Returns false when the event does not exist. */
  delete(id: string): Promise<boolean>;
}
