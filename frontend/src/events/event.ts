export const eventCategories = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'] as const;

export type EventCategory = (typeof eventCategories)[number];

export const categoryNames: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
  OTHER: 'Other',
};

/** The largest number of seats that the API can store. */
export const MAX_SEATS = 2_147_483_647;

/** An event as the API sends it. Named like this because "Event" already exists in browsers. */
export interface TicketEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  /** Date and time in UTC, ISO 8601. */
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description: string | null;
}
