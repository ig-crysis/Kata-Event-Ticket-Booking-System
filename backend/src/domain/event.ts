export const eventCategories = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'] as const;

export type EventCategory = (typeof eventCategories)[number];

export interface Event {
  id: string;
  /** Stored in uppercase. */
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  price: number;
  seatsAvailable: number;
  description: string | null;
}
