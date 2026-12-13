import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from '../App';
import type { TicketEvent } from '../events/event';
import { jazzBooking } from '../test/bookings';
import { jazzNight } from '../test/events';
import { mockApi, noAnswer } from '../test/mockApi';
import { errorResponse, jsonResponse, storeSession, userSession } from '../test/sessions';

const LIST = 'GET /events/search';
const EVENT = 'GET /events/e1';
const BOOK = 'POST /events/e1/book';

const listed = (changes: Partial<TicketEvent> = {}) => ({
  [LIST]: () => jsonResponse(200, [{ ...jazzNight, ...changes }]),
});
const reloaded = (changes: Partial<TicketEvent> = {}) => ({
  [EVENT]: () => jsonResponse(200, { ...jazzNight, ...changes }),
});

const card = () => screen.getByTestId('event-card-JAZZ-1');
const dialog = () => screen.getByRole('dialog', { name: 'Book Jazz Night' });
const tickets = () => screen.getByLabelText('Tickets');
const total = () => screen.getByTestId('booking-total');
const confirm = () => screen.getByTestId('booking-confirm');

async function openDialog() {
  storeSession(userSession);
  window.history.replaceState(null, '', '/');
  render(<App />);
  await userEvent.click(await screen.findByTestId('book-button'));
}

async function typeTickets(value: string) {
  await userEvent.clear(tickets());
  if (value) await userEvent.type(tickets(), value);
}

describe('BookingDialog', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows the event and starts with one ticket', async () => {
    mockApi(listed({ description: 'An evening of live jazz' }));
    await openDialog();

    expect(dialog()).toHaveTextContent('Town Hall');
    expect(dialog()).toHaveTextContent('An evening of live jazz');
    expect(tickets()).toHaveValue(1);
    expect(total()).toHaveTextContent('₹499.50');
  });

  it('counts the tickets from 1 to the seats that are left, with the total', async () => {
    mockApi(listed({ seatsAvailable: 3, price: 0.1 }));
    await openDialog();
    const fewer = screen.getByRole('button', { name: 'One ticket less' });
    const more = screen.getByRole('button', { name: 'One ticket more' });
    expect(fewer).toBeDisabled();

    await userEvent.click(more);
    await userEvent.click(more);

    expect(tickets()).toHaveValue(3);
    expect(total()).toHaveTextContent('₹0.30');
    expect(more).toBeDisabled();

    await userEvent.click(fewer);
    expect(tickets()).toHaveValue(2);
  });

  it.each([
    ['', 'Enter a whole number of 1 or more'],
    ['0', 'Enter a whole number of 1 or more'],
    ['1.5', 'Enter a whole number of 1 or more'],
    ['4', 'Only 3 seats are left'],
  ])('does not send "%s" tickets', async (value, message) => {
    const requests = mockApi(listed({ seatsAvailable: 3 }));
    await openDialog();
    await typeTickets(value);
    expect(total()).toHaveTextContent('–');

    await userEvent.click(confirm());

    expect(screen.getByTestId('booking-tickets-error')).toHaveTextContent(message);
    expect(tickets()).toHaveFocus();
    expect(requests.map(({ route }) => route)).toEqual([LIST]);
  });

  it('books, shows the total of the API and the new number of seats', async () => {
    const requests = mockApi({
      ...listed(),
      [BOOK]: () => jsonResponse(201, { ...jazzBooking, totalPrice: 1100 }),
      ...reloaded({ price: 550, seatsAvailable: 110 }),
    });
    await openDialog();
    await userEvent.click(screen.getByRole('button', { name: 'One ticket more' }));
    expect(total()).toHaveTextContent('₹999');

    await userEvent.click(confirm());

    const toast = await screen.findByTestId('toast-success');
    expect(toast).toHaveTextContent('You booked 2 tickets for Jazz Night. Total: ₹1,100');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requests.find(({ route }) => route === BOOK)?.body).toEqual({ tickets: 2 });
    await waitFor(() => expect(card()).toHaveTextContent('110 seats left'));
    expect(card()).toHaveTextContent('₹550');
  });

  it('takes the seats off the card while the event loads again', async () => {
    mockApi({ ...listed(), [BOOK]: () => jsonResponse(201, jazzBooking) });
    await openDialog();

    await userEvent.click(confirm());

    await waitFor(() => expect(card()).toHaveTextContent('118 seats left'));
  });

  it('says when the event sold out meanwhile', async () => {
    mockApi({
      ...listed(),
      [BOOK]: () => errorResponse(409, 'SOLD_OUT', 'This event is sold out'),
      ...reloaded({ seatsAvailable: 0 }),
    });
    await openDialog();

    await userEvent.click(confirm());

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent('This event is sold out');
    await waitFor(() => expect(confirm()).toBeDisabled());
    expect(card()).toHaveTextContent('Sold out');
  });

  it('corrects the number of seats when there are too few, so that it can be tried again', async () => {
    mockApi({
      ...listed(),
      [BOOK]: () => errorResponse(409, 'INSUFFICIENT_SEATS', 'Only 1 seat is available'),
      ...reloaded({ seatsAvailable: 1 }),
    });
    await openDialog();
    await typeTickets('2');

    await userEvent.click(confirm());

    expect(await screen.findByTestId('booking-error')).toHaveTextContent(
      'Only 1 seat is available',
    );
    await waitFor(() => expect(card()).toHaveTextContent('1 seat left'));
    await userEvent.click(screen.getByRole('button', { name: 'One ticket less' }));
    expect(tickets()).toHaveValue(1);
    expect(confirm()).toBeEnabled();
  });

  it.each([
    ['the connection breaks', noAnswer],
    ['something before the API answers', () => new Response('Bad gateway', { status: 502 })],
    ['the API fails', () => errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong')],
    ['the answer cannot be read', () => new Response('{', { status: 201 })],
  ])('does not send again when %s, because it may be booked', async (_case, answer) => {
    const requests = mockApi({
      ...listed(),
      [BOOK]: answer,
      ...reloaded({ seatsAvailable: 119 }),
    });
    await openDialog();

    await userEvent.click(confirm());

    expect(await screen.findByTestId('booking-uncertain')).toHaveTextContent(
      'Your booking may have been made',
    );
    expect(screen.queryByTestId('booking-confirm')).not.toBeInTheDocument();
    expect(screen.queryByTestId('booking-form')).not.toBeInTheDocument();
    await waitFor(() => expect(card()).toHaveTextContent('119 seats left'));
    expect(requests.filter(({ route }) => route === BOOK)).toHaveLength(1);

    await userEvent.click(screen.getByTestId('booking-check-link'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('My bookings');
  });

  it('stays open until the answer comes', async () => {
    mockApi(listed());
    await openDialog();

    await userEvent.click(confirm());
    await userEvent.keyboard('{Escape}');

    expect(confirm()).toHaveAttribute('aria-busy', 'true');
    expect(dialog()).toBeInTheDocument();
  });

  it('closes with Esc and gives the focus back', async () => {
    mockApi(listed());
    await openDialog();
    expect(dialog()).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('book-button')).toHaveFocus();
  });

  it('turns off when the event starts while it is open', async () => {
    vi.useFakeTimers({ now: Date.parse(jazzNight.startsAt) - 24_000 });
    mockApi(listed());
    storeSession(userSession);
    window.history.replaceState(null, '', '/');
    render(<App />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    fireEvent.click(screen.getByTestId('book-button'));
    expect(confirm()).toBeEnabled();

    // In two steps, because React only renders at the end of each one.
    await act(() => vi.advanceTimersByTimeAsync(23_999));
    expect(confirm()).toBeEnabled();
    await act(() => vi.advanceTimersByTimeAsync(1));

    expect(confirm()).toBeDisabled();
    expect(dialog()).toHaveTextContent('This event has already started');
  });
});
