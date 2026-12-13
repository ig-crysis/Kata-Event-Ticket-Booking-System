import type { MyBooking } from './booking';

export const bookingTabs = ['upcoming', 'past', 'cancelled'] as const;
export type BookingTab = (typeof bookingTabs)[number];

/** The tab in the web address. An unknown one is ignored. */
export function readTab(params: URLSearchParams): BookingTab {
  return bookingTabs.find((tab) => tab === params.get('show')) ?? 'upcoming';
}

function tabOf({ status, event }: MyBooking, now: number): BookingTab {
  if (status === 'CANCELLED') return 'cancelled';
  return Date.parse(event.startsAt) <= now ? 'past' : 'upcoming';
}

const startOf = ({ event }: MyBooking) => Date.parse(event.startsAt);
const cancelledAtOf = ({ cancelledAt }: MyBooking) => (cancelledAt ? Date.parse(cancelledAt) : 0);

/** What comes next is first in "upcoming", and what happened last is first in the other tabs. */
const orders: Record<BookingTab, (a: MyBooking, b: MyBooking) => number> = {
  upcoming: (a, b) => startOf(a) - startOf(b),
  past: (a, b) => startOf(b) - startOf(a),
  cancelled: (a, b) => cancelledAtOf(b) - cancelledAtOf(a),
};

export function groupBookings(bookings: MyBooking[], now: number): Record<BookingTab, MyBooking[]> {
  const inTab = (tab: BookingTab) =>
    bookings.filter((booking) => tabOf(booking, now) === tab).sort(orders[tab]);
  return { upcoming: inTab('upcoming'), past: inTab('past'), cancelled: inTab('cancelled') };
}
