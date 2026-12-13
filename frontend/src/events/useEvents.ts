import type { TicketEvent } from './event';
import type { EventFilters } from './filters';

export interface EventList {
  /** The last events that arrived, also while newer ones are loading. */
  events: TicketEvent[] | null;
  /** Why the events could not be loaded. */
  error: string | null;
  isLoading: boolean;
  retry: () => void;
}

export function useEvents(_filters: EventFilters): EventList {
  throw new Error('Not implemented');
}
