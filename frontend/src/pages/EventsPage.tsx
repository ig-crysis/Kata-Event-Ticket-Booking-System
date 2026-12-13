import { useState } from 'react';
import { useSearchParams } from 'react-router';

import type { Booking } from '../bookings/booking';
import { BookingDialog } from '../bookings/BookingDialog';
import { Page } from '../components/layout/Page';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Select } from '../components/ui/Field';
import type { TicketEvent } from '../events/event';
import { EventGrid, EventGridPlaceholder } from '../events/EventGrid';
import { FilterForm } from '../events/FilterForm';
import { countFilters, readFilters, writeFilters } from '../events/filters';
import { readSorting, sortEvents } from '../events/sorting';
import { useEvents } from '../events/useEvents';
import { useFilterDraft } from '../events/useFilterDraft';
import { formatPrice } from '../lib/format';
import { useNow } from '../lib/useNow';
import { useToast } from '../toast/toastContext';

const eventCount = (count: number) => (count === 1 ? '1 event' : `${count} events`);

/** The filters and the order live in the web address, so a search can be shared and survives a reload. */
export function EventsPage() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const sorting = readSorting(params);
  const hasFilters = countFilters(filters) > 0;

  const { events, error, isLoading, retry, takeSeats, reloadEvent } = useEvents(filters);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const chosen = events?.find(({ id }) => id === chosenId);
  const showToast = useToast();
  const now = useNow((events ?? []).map(({ startsAt }) => Date.parse(startsAt)));
  const draft = useFilterDraft(filters, (next) =>
    setParams((current) => writeFilters(current, next), { replace: true }),
  );

  const changeSorting = (value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === 'date') next.delete('sort');
        else next.set('sort', value);
        return next;
      },
      { replace: true },
    );

  const finishBooking = (event: TicketEvent, { tickets, totalPrice }: Booking) => {
    setChosenId(null);
    takeSeats(event.id, tickets);
    reloadEvent(event.id);
    // The total comes from the API, because the price can change while the dialog is open.
    const count = tickets === 1 ? '1 ticket' : `${tickets} tickets`;
    showToast(
      `You booked ${count} for ${event.name}. Total: ${formatPrice(totalPrice)}`,
      'success',
    );
  };

  const results = () => {
    if (error) {
      return (
        <EmptyState
          title="The events could not be loaded"
          data-testid="events-error"
          action={
            <Button data-testid="events-retry" onClick={retry}>
              Try again
            </Button>
          }
        >
          {error}
        </EmptyState>
      );
    }
    if (!events) return <EventGridPlaceholder />;
    if (events.length > 0) {
      return (
        <EventGrid
          events={sortEvents(events, sorting)}
          now={now}
          isLoading={isLoading}
          onBook={({ id }) => setChosenId(id)}
        />
      );
    }
    if (!hasFilters) {
      return (
        <EmptyState title="No upcoming events" data-testid="events-empty">
          New events are added from time to time, so come back later.
        </EmptyState>
      );
    }
    return (
      <EmptyState
        title="No events match your filters"
        data-testid="events-empty"
        action={
          <Button data-testid="events-empty-clear" onClick={draft.clear}>
            Clear filters
          </Button>
        }
      >
        Try another name or fewer filters.
      </EmptyState>
    );
  };

  return (
    <Page title="Upcoming events" data-testid="events-page">
      <FilterForm draft={draft} />
      <div className="my-6 flex flex-wrap items-end gap-x-4 gap-y-3">
        <p role="status" className="py-2 text-lg font-semibold" data-testid="events-count">
          {events && eventCount(events.length)}
        </p>
        {hasFilters && (
          <Button variant="quiet" data-testid="clear-filters" onClick={draft.clear}>
            Clear filters
          </Button>
        )}
        <div className="ml-auto w-52">
          <Select
            label="Sort by"
            value={sorting}
            data-testid="sort-select"
            onChange={(event) => changeSorting(event.target.value)}
          >
            <option value="date">Date: soonest first</option>
            <option value="price">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </Select>
        </div>
      </div>
      {results()}
      {chosen && (
        <BookingDialog
          event={chosen}
          now={now}
          onClose={() => setChosenId(null)}
          onBooked={(booking) => finishBooking(chosen, booking)}
          onFailed={() => reloadEvent(chosen.id)}
        />
      )}
    </Page>
  );
}
