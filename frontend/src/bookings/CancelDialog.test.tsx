import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from '../App';
import { jazzBooking, myJazzBooking } from '../test/bookings';
import { jazzNight } from '../test/events';
import { mockApi, noAnswer } from '../test/mockApi';
import { errorResponse, jsonResponse, storeSession, userSession } from '../test/sessions';
import type { MyBooking } from './booking';

const LIST = 'GET /bookings/me';
const CANCEL = 'POST /bookings/b1/cancel';

const cancelledChanges = {
  status: 'CANCELLED',
  cancelledAt: '2029-12-02T10:00:00.000Z',
} as const;
const cancelledBooking: MyBooking = { ...myJazzBooking, ...cancelledChanges, canCancel: false };

const listed = (booking: MyBooking) => () => jsonResponse(200, [booking]);

function open(path = '/bookings') {
  storeSession(userSession);
  window.history.replaceState(null, '', path);
  render(<App />);
}

async function openDialog() {
  open();
  await userEvent.click(await screen.findByTestId('cancel-button'));
}

const dialog = () => screen.getByRole('dialog', { name: 'Cancel this booking?' });
const confirm = () => screen.getByTestId('cancel-confirm');
const tab = (name: string) => screen.getByTestId(`bookings-tab-${name}`);

describe('cancelling a booking', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each([
    ['a cancelled booking', '?show=cancelled', cancelledBooking],
    ['a booking that the API does not allow to cancel', '', { ...myJazzBooking, canCancel: false }],
  ])('has no button on %s', async (_case, search, booking) => {
    mockApi({ [LIST]: listed(booking) });
    open(`/bookings${search}`);

    const card = await screen.findByTestId('booking-card-b1');

    expect(within(card).queryByTestId('cancel-button')).not.toBeInTheDocument();
  });

  it('has no button any more when the event has started', async () => {
    vi.useFakeTimers({ now: Date.parse(jazzNight.startsAt) - 5000 });
    mockApi({ [LIST]: listed(myJazzBooking) });
    open();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.getByTestId('cancel-button')).toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(5000));
    fireEvent.click(tab('past'));

    expect(screen.getByTestId('booking-card-b1')).toBeInTheDocument();
    expect(screen.queryByTestId('cancel-button')).not.toBeInTheDocument();
  });

  it('asks first, and keeps the booking if that is the answer', async () => {
    const requests = mockApi({ [LIST]: listed(myJazzBooking) });
    await openDialog();
    expect(dialog()).toHaveTextContent('2 tickets for Jazz Night');

    await userEvent.click(screen.getByTestId('cancel-keep'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requests.map(({ route }) => route)).toEqual([LIST]);
  });

  it('cancels the booking and moves it to the cancelled ones', async () => {
    const requests = mockApi({
      [LIST]: listed(myJazzBooking),
      [CANCEL]: () => jsonResponse(200, { ...jazzBooking, ...cancelledChanges }),
    });
    await openDialog();

    await userEvent.dblClick(confirm());

    expect(await screen.findByTestId('toast-success')).toHaveTextContent(
      'Your booking for Jazz Night is cancelled',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requests.filter(({ route }) => route === CANCEL)).toHaveLength(1);

    await userEvent.click(tab('cancelled'));
    expect(screen.getByTestId('booking-status')).toHaveTextContent('Cancelled');
    expect(screen.queryByTestId('cancel-button')).not.toBeInTheDocument();
  });

  it('shows why it was refused, and loads the bookings again', async () => {
    let booking = myJazzBooking;
    mockApi({
      [LIST]: () => jsonResponse(200, [booking]),
      [CANCEL]: () => {
        booking = cancelledBooking; // In another tab of the browser.
        return errorResponse(409, 'BOOKING_ALREADY_CANCELLED', 'This booking is already cancelled');
      },
    });
    await openDialog();

    await userEvent.click(confirm());

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      'This booking is already cancelled',
    );
    await waitFor(() => expect(tab('cancelled')).toHaveTextContent('Cancelled (1)'));
    expect(confirm()).toBeDisabled();
  });

  it('can be tried again without an answer, because tickets only go back once', async () => {
    let answer = noAnswer;
    mockApi({ [LIST]: listed(myJazzBooking), [CANCEL]: () => answer() });
    await openDialog();

    await userEvent.click(confirm());
    expect(await screen.findByTestId('cancel-error')).toHaveTextContent(
      'The server cannot be reached',
    );

    answer = () => jsonResponse(200, { ...jazzBooking, ...cancelledChanges });
    await userEvent.click(confirm());
    expect(await screen.findByTestId('toast-success')).toBeInTheDocument();
  });

  it('keeps the bookings on the page when they cannot be loaded again', async () => {
    let list = listed(myJazzBooking);
    mockApi({
      [LIST]: () => list(),
      [CANCEL]: () => {
        list = () => errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong');
        return errorResponse(409, 'EVENT_ALREADY_STARTED', 'This event has already started');
      },
    });
    await openDialog();

    await userEvent.click(confirm());

    expect(await screen.findByTestId('cancel-error')).toHaveTextContent('already started');
    expect(screen.getByTestId('booking-card-b1')).toBeInTheDocument();
    expect(screen.queryByTestId('bookings-error')).not.toBeInTheDocument();
  });

  it('stays open until the answer comes', async () => {
    mockApi({ [LIST]: listed(myJazzBooking) });
    await openDialog();

    await userEvent.click(confirm());
    await userEvent.keyboard('{Escape}');

    expect(dialog()).toBeInTheDocument();
    expect(confirm()).toHaveAttribute('aria-busy', 'true');
  });
});
