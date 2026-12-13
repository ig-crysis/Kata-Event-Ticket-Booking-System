import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import type { MyBooking } from '../bookings/booking';
import { BookingCard } from '../bookings/BookingCard';
import { type BookingTab, bookingTabs, groupBookings, readTab } from '../bookings/bookingTabs';
import { CancelDialog } from '../bookings/CancelDialog';
import { useBookings } from '../bookings/useBookings';
import { Page } from '../components/layout/Page';
import { Button, buttonStyle } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useNow } from '../lib/useNow';
import { useToast } from '../toast/toastContext';

const tabNames: Record<BookingTab, string> = {
  upcoming: 'Upcoming',
  past: 'Past',
  cancelled: 'Cancelled',
};

/** What an empty tab says about the bookings that belong there. */
const emptyTexts: Record<BookingTab, string> = {
  upcoming: 'Tickets that you book appear here.',
  past: 'Bookings appear here when their event has started.',
  cancelled: 'Bookings that you cancel appear here.',
};

export function BookingsPage() {
  const [params] = useSearchParams();
  const tab = readTab(params);
  const { bookings, error, retry, reload, markCancelled } = useBookings();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const chosen = bookings?.find(({ id }) => id === chosenId);
  const showToast = useToast();
  const now = useNow((bookings ?? []).map(({ event }) => Date.parse(event.startsAt)));

  // The answer of the API can be old: the event may have started since then.
  const canCancel = (booking: MyBooking) =>
    booking.canCancel && Date.parse(booking.event.startsAt) > now;

  const content = () => {
    if (error) {
      return (
        <EmptyState
          title="Your bookings could not be loaded"
          data-testid="bookings-error"
          action={
            <Button data-testid="bookings-retry" onClick={retry}>
              Try again
            </Button>
          }
        >
          {error}
        </EmptyState>
      );
    }
    if (!bookings) {
      return (
        <div role="status" className="grid gap-4" data-testid="bookings-loading">
          <span className="sr-only">Loading your bookings</span>
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      );
    }

    const groups = groupBookings(bookings, now);
    const shown = groups[tab];
    return (
      <>
        <nav aria-label="Kinds of bookings" className="mb-6 flex flex-wrap sm:gap-x-2">
          {bookingTabs.map((name) => (
            <Link
              key={name}
              to={name === 'upcoming' ? '/bookings' : `/bookings?show=${name}`}
              replace
              aria-current={name === tab ? 'true' : undefined}
              className="flex min-h-11 items-center border-b-4 border-transparent px-2 font-bold sm:px-3 hover:border-field aria-[current]:border-marigold"
              data-testid={`bookings-tab-${name}`}
            >
              {tabNames[name]} ({groups[name].length})
            </Link>
          ))}
        </nav>
        {shown.length > 0 ? (
          <ul className="grid gap-4" data-testid="bookings-list">
            {shown.map((booking) => (
              <li key={booking.id}>
                <BookingCard
                  booking={booking}
                  onCancel={canCancel(booking) ? () => setChosenId(booking.id) : undefined}
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={bookings.length === 0 ? 'No bookings yet' : `No ${tab} bookings`}
            data-testid="bookings-empty"
            action={
              <Link to="/" className={buttonStyle()} data-testid="bookings-empty-link">
                Find an event
              </Link>
            }
          >
            {emptyTexts[bookings.length === 0 ? 'upcoming' : tab]}
          </EmptyState>
        )}
      </>
    );
  };

  return (
    <Page title="My bookings" data-testid="bookings-page">
      {content()}
      {chosen && (
        <CancelDialog
          booking={chosen}
          canCancel={canCancel(chosen)}
          onClose={() => setChosenId(null)}
          onCancelled={(cancelled) => {
            setChosenId(null);
            markCancelled(cancelled);
            showToast(`Your booking for ${chosen.event.name} is cancelled`, 'success');
          }}
          onFailed={reload}
        />
      )}
    </Page>
  );
}
