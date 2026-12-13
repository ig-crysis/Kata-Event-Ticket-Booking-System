import { useEffect, useRef, useState } from 'react';

import { api } from '../lib/api';
import { messageOf } from '../lib/apiError';
import type { TicketEvent } from './event';
import { type EventFilters, toSearchQuery } from './filters';

export interface EventList {
  /** The last events that arrived, also while newer ones are loading. */
  events: TicketEvent[] | null;
  /** Why the events could not be loaded. */
  error: string | null;
  isLoading: boolean;
  retry: () => void;
  /** Takes booked seats off at once, until the event is loaded again. */
  takeSeats: (eventId: string, seats: number) => void;
  /** Loads one event again, for the right number of seats and price. */
  reloadEvent: (eventId: string) => void;
  /** Shows this state of an event, also when the event is new. */
  putEvent: (event: TicketEvent) => void;
  removeEvent: (eventId: string) => void;
}

interface Answer {
  /** What was asked for. */
  request: string;
  events: TicketEvent[] | null;
  error: string | null;
}

/** The upcoming events that match the filters. They load again when the filters change. */
export function useEvents(filters: EventFilters): EventList {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [attempt, setAttempt] = useState(1);
  // As text, because equal filters in a new object are the same request.
  const request = JSON.stringify({ attempt, query: toSearchQuery(filters) });

  useEffect(() => {
    let isNewest = true;
    const { query } = JSON.parse(request) as { query: Record<string, string> };
    const accept = (events: TicketEvent[] | null, error: string | null) => {
      if (isNewest) setAnswer({ request, events, error });
    };

    api.get<TicketEvent[]>('/events/search', query).then(
      (events) => accept(events, null),
      (error: unknown) => accept(null, messageOf(error)),
    );
    return () => {
      isNewest = false; // Answers can arrive in another order than the requests.
    };
  }, [request]);

  /** The newest reload of each event. */
  const reloads = useRef(new Map<string, number>());

  const changeEvents = (change: (events: TicketEvent[]) => TicketEvent[]) =>
    setAnswer((current) =>
      current?.events ? { ...current, events: change(current.events) } : current,
    );

  const changeEvent = (eventId: string, change: (event: TicketEvent) => TicketEvent) =>
    changeEvents((events) => events.map((event) => (event.id === eventId ? change(event) : event)));

  const nextReload = (eventId: string) => {
    const reload = (reloads.current.get(eventId) ?? 0) + 1;
    reloads.current.set(eventId, reload);
    return reload;
  };

  const reloadEvent = (eventId: string) => {
    const reload = nextReload(eventId);
    api.get<TicketEvent>(`/events/${eventId}`).then(
      (event) => {
        if (reloads.current.get(eventId) === reload) changeEvent(eventId, () => event);
      },
      () => undefined, // What is shown may be old, but it is better than nothing.
    );
  };

  const putEvent = (event: TicketEvent) => {
    nextReload(event.id); // A reload that is still running has older data.
    changeEvents((events) =>
      events.some(({ id }) => id === event.id)
        ? events.map((other) => (other.id === event.id ? event : other))
        : [...events, event],
    );
  };

  const isLoading = answer?.request !== request;
  return {
    events: answer?.events ?? null,
    error: isLoading ? null : (answer?.error ?? null),
    isLoading,
    retry: () => setAttempt((count) => count + 1),
    takeSeats: (eventId, seats) =>
      changeEvent(eventId, (event) => ({ ...event, seatsAvailable: event.seatsAvailable - seats })),
    reloadEvent,
    putEvent,
    removeEvent: (eventId) => changeEvents((events) => events.filter(({ id }) => id !== eventId)),
  };
}
