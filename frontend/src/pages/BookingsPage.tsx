import { Link, useSearchParams } from 'react-router';

import { BookingCard } from '../bookings/BookingCard';
import { type BookingTab, bookingTabs, groupBookings, readTab } from '../bookings/bookingTabs';
import { useBookings } from '../bookings/useBookings';
import { Page } from '../components/layout/Page';
import { Button, buttonStyle } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useNow } from '../lib/useNow';

const tabNames: Record<BookingTab, string> = {
  upcoming: 'Upcoming',
  past: 'Past',
  cancelled: 'Cancelled',
};

export function BookingsPage() {
  const [params] = useSearchParams();
  const tab = readTab(params);
  const { bookings, error, retry } = useBookings();
  const now = useNow((bookings ?? []).map(({ event }) => Date.parse(event.startsAt)));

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
        <nav aria-label="Kinds of bookings" className="mb-6 flex flex-wrap gap-x-2 gap-y-1">
          {bookingTabs.map((name) => (
            <Link
              key={name}
              to={name === 'upcoming' ? '/bookings' : `/bookings?show=${name}`}
              replace
              aria-current={name === tab ? 'true' : undefined}
              className="flex min-h-11 items-center border-b-4 border-transparent px-3 font-bold hover:border-field aria-[current]:border-marigold"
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
                <BookingCard booking={booking} />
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
            Tickets that you book appear here.
          </EmptyState>
        )}
      </>
    );
  };

  return (
    <Page title="My bookings" data-testid="bookings-page">
      {content()}
    </Page>
  );
}
