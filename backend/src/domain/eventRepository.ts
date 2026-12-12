import type { Event } from './event';

export type NewEvent = Omit<Event, 'id'>;

export interface EventRepository {
  create(event: NewEvent): Promise<Event>;
}
