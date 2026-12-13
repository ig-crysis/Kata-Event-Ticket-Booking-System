import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from '../App';
import type { MyBooking } from '../bookings/booking';
import { myJazzBooking } from '../test/bookings';
import { jazzNight } from '../test/events';
import { mockApi } from '../test/mockApi';
import { errorResponse, jsonResponse, storeSession, userSession } from '../test/sessions';

const LIST = 'GET /bookings/me';
const START = Date.parse(jazzNight.startsAt);

const booking = (id: string, startsAt: string, changes: Partial<MyBooking> = {}): MyBooking => ({
  ...myJazzBooking,
  id,
  event: { ...jazzNight, startsAt },
  ...changes,
});
const listed = (...bookings: MyBooking[]) => ({ [LIST]: () => jsonResponse(200, bookings) });

const cancelled = { status: 'CANCELLED', canCancel: false } as const;
const past = { canCancel: false };

function open(path = '/bookings') {
  storeSession(userSession);
  window.history.replaceState(null, '', path);
  render(<App />);
}

const card = (id = 'b1') => screen.getByTestId(`booking-card-${id}`);
const shownIds = () =>
  screen
    .queryAllByTestId(/^booking-card-/)
    .map((element) => element.dataset.testid?.replace('booking-card-', ''));
const tab = (name: string) => screen.getByTestId(`bookings-tab-${name}`);

describe('BookingsPage', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Kolkata');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('shows everything about a booking, with what was paid', async () => {
    mockApi(listed({ ...myJazzBooking, event: { ...jazzNight, price: 700 } }));
    open();

    const shown = within(await screen.findByTestId('booking-card-b1'));

    expect(shown.getByRole('heading', { level: 2 })).toHaveTextContent('Jazz Night');
    expect(shown.getByTestId('booking-date')).toHaveTextContent('Sat, Jan 5, 2030, 7:30 PM');
    expect(shown.getByTestId('booking-venue')).toHaveTextContent('Town Hall');
    expect(shown.getByTestId('booking-ticket-count')).toHaveTextContent('2');
    expect(shown.getByTestId('booking-total-price')).toHaveTextContent('₹999');
    expect(shown.getByTestId('booking-booked-at')).toHaveTextContent('Sat, Dec 1, 2029, 3:30 PM');
    expect(shown.getByTestId('booking-status')).toHaveTextContent('Confirmed');
  });

  it('has a tab for upcoming, past and cancelled bookings, each in a useful order', async () => {
    mockApi(
      listed(
        booking('late', '2090-01-02T10:00:00.000Z'),
        booking('soon', '2090-01-01T10:00:00.000Z'),
        booking('long-ago', '2020-01-01T10:00:00.000Z', past),
        booking('recent', '2021-01-01T10:00:00.000Z', past),
        booking('first-off', '2090-01-01T10:00:00.000Z', {
          ...cancelled,
          cancelledAt: '2025-01-01T10:00:00.000Z',
        }),
        booking('last-off', '2020-01-01T10:00:00.000Z', {
          ...cancelled,
          cancelledAt: '2025-01-02T10:00:00.000Z',
        }),
      ),
    );
    open();

    await screen.findByTestId('booking-card-soon');
    expect(shownIds()).toEqual(['soon', 'late']);
    expect(tab('upcoming')).toHaveAttribute('aria-current', 'true');
    expect(tab('past')).toHaveTextContent('Past (2)');

    await userEvent.click(tab('past'));
    expect(shownIds()).toEqual(['recent', 'long-ago']);
    expect(tab('upcoming')).not.toHaveAttribute('aria-current');

    await userEvent.click(tab('cancelled'));
    expect(shownIds()).toEqual(['last-off', 'first-off']);
    expect(within(card('last-off')).getByTestId('booking-status')).toHaveTextContent('Cancelled');
    expect(window.location.search).toBe('?show=cancelled');
  });

  it.each([
    ['?show=past', ['old']],
    ['?show=nonsense', ['new']],
  ])('opens the tab of the web address %s', async (search, ids) => {
    mockApi(
      listed(
        booking('new', '2090-01-01T10:00:00.000Z'),
        booking('old', '2020-01-01T10:00:00.000Z', past),
      ),
    );
    open(`/bookings${search}`);

    await screen.findByTestId('bookings-list');
    expect(shownIds()).toEqual(ids);
  });

  it('moves a booking to the past at the moment its event starts', async () => {
    vi.useFakeTimers({ now: START - 5000 });
    mockApi(listed(myJazzBooking));
    open();
    await act(() => vi.advanceTimersByTimeAsync(0));

    await act(() => vi.advanceTimersByTimeAsync(4999));
    expect(shownIds()).toEqual(['b1']);

    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(shownIds()).toEqual([]);
    expect(tab('past')).toHaveTextContent('Past (1)');
  });

  it('leads to the events when there are no bookings', async () => {
    mockApi(listed());
    open();

    expect(await screen.findByTestId('bookings-empty')).toHaveTextContent('No bookings yet');
    await userEvent.click(screen.getByTestId('bookings-empty-link'));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Upcoming events');
  });

  it.each([
    ['upcoming', 'No upcoming bookings', 'Tickets that you book appear here.'],
    ['past', 'No past bookings', 'Bookings appear here when their event has started.'],
    ['cancelled', 'No cancelled bookings', 'Bookings that you cancel appear here.'],
  ])('says what belongs in the empty tab "%s"', async (name, title, text) => {
    const other = name === 'upcoming' ? booking('b1', '2020-01-01T10:00:00.000Z', past) : undefined;
    mockApi(listed(other ?? myJazzBooking));
    open(`/bookings?show=${name}`);

    const empty = await screen.findByTestId('bookings-empty');

    expect(empty).toHaveTextContent(title);
    expect(empty).toHaveTextContent(text);
  });

  it('shows placeholders first, and loads again after a failure', async () => {
    let answer = () => errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong');
    mockApi({ [LIST]: () => answer() });
    open();
    expect(screen.getByTestId('bookings-loading')).toBeInTheDocument();

    expect(await screen.findByTestId('bookings-error')).toHaveTextContent('Something went wrong');
    answer = () => jsonResponse(200, [myJazzBooking]);
    await userEvent.click(screen.getByTestId('bookings-retry'));

    expect(await screen.findByTestId('booking-card-b1')).toBeInTheDocument();
  });
});
