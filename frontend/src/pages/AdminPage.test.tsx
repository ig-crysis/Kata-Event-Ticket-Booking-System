import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from '../App';
import type { TicketEvent } from '../events/event';
import { jazzNight } from '../test/events';
import { mockApi, noAnswer } from '../test/mockApi';
import { adminSession, errorResponse, jsonResponse, storeSession } from '../test/sessions';

const LIST = 'GET /events/search';

const cityDerby: TicketEvent = {
  ...jazzNight,
  id: 'e2',
  code: 'DERBY-1',
  name: 'City Derby',
  category: 'SPORTS',
  startsAt: '2030-01-03T14:00:00.000Z',
  seatsAvailable: 0,
};
const hamlet: TicketEvent = {
  ...jazzNight,
  id: 'e3',
  code: 'HAMLET-1',
  name: 'Hamlet',
  category: 'THEATRE',
  startsAt: '2030-01-09T14:00:00.000Z',
};

const listed = (...events: TicketEvent[]) => ({ [LIST]: () => jsonResponse(200, events) });

function open() {
  storeSession(adminSession);
  window.history.replaceState(null, '', '/admin');
  render(<App />);
}

const row = (code = 'JAZZ-1') => screen.findByTestId(`admin-row-${code}`);
const shownCodes = () =>
  screen
    .queryAllByTestId(/^admin-row-/)
    .map((element) => element.dataset.testid?.replace('admin-row-', ''));

describe('AdminPage', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Kolkata');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('shows the events in a table, with dates in the own time zone', async () => {
    mockApi(listed(jazzNight));
    open();

    const shown = within(await row());

    expect(shown.getByTestId('admin-cell-code')).toHaveTextContent('JAZZ-1');
    expect(shown.getByTestId('admin-cell-name')).toHaveTextContent('Jazz Night');
    expect(shown.getByTestId('admin-cell-venue')).toHaveTextContent('Town Hall');
    expect(shown.getByTestId('admin-cell-category')).toHaveTextContent('Concert');
    expect(shown.getByTestId('admin-cell-date')).toHaveTextContent('Sat, Jan 5, 2030, 7:30 PM');
    expect(shown.getByTestId('admin-cell-price')).toHaveTextContent('₹499.50');
    expect(shown.getByTestId('admin-cell-seats')).toHaveTextContent('120');
    const headers = screen.getAllByRole('columnheader').map(({ textContent }) => textContent);
    expect(headers).toEqual(['Code', 'Name', 'Category', 'Date', 'Price', 'Seats', 'Actions']);
  });

  it('says that only upcoming events are listed', async () => {
    mockApi(listed(jazzNight));
    open();

    expect(await screen.findByTestId('admin-upcoming-note')).toHaveTextContent(
      'Events that have started are not listed',
    );
  });

  it('sorts by date, and the other way round', async () => {
    mockApi(listed(jazzNight, hamlet, cityDerby));
    open();
    await row();
    const header = screen.getByRole('columnheader', { name: /date/i });
    expect(shownCodes()).toEqual(['DERBY-1', 'JAZZ-1', 'HAMLET-1']);
    expect(header).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(screen.getByTestId('admin-sort-date'));
    expect(shownCodes()).toEqual(['HAMLET-1', 'JAZZ-1', 'DERBY-1']);
    expect(header).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(screen.getByTestId('admin-sort-date'));
    expect(shownCodes()).toEqual(['DERBY-1', 'JAZZ-1', 'HAMLET-1']);
  });

  it.each([
    ['ham', ['HAMLET-1']],
    [' derby-1 ', ['DERBY-1']],
    ['', ['DERBY-1', 'JAZZ-1', 'HAMLET-1']],
  ])('finds "%s" in the names and codes', async (text, codes) => {
    const requests = mockApi(listed(jazzNight, hamlet, cityDerby));
    open();
    await row();

    if (text) await userEvent.type(screen.getByLabelText('Search by name or code'), text);

    expect(shownCodes()).toEqual(codes);
    expect(screen.getByTestId('admin-count')).toHaveTextContent(
      codes.length === 1 ? '1 event' : '3 events',
    );
    expect(requests).toHaveLength(1);
  });

  it.each([
    ['nothing', [jazzNight], 'No events match your search'],
    ['', [], 'No upcoming events'],
  ])('says when there is nothing to show for "%s"', async (text, events, message) => {
    mockApi(listed(...events));
    open();
    if (text) await userEvent.type(await screen.findByTestId('admin-search'), text);

    expect(await screen.findByTestId('admin-empty')).toHaveTextContent(message);
  });

  const type = (field: string, value: string) =>
    fireEvent.change(screen.getByTestId(`event-form-${field}`), { target: { value } });
  const press = (testId: string) => userEvent.click(screen.getByTestId(testId));
  const pressInRow = async (testId: string, code?: string) =>
    userEvent.click(within(await row(code)).getByTestId(testId));
  const success = () => screen.findByTestId('toast-success');
  const expectNoDialog = () => expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  const fillIn = () => {
    type('code', 'derby-1');
    type('name', 'City Derby');
    type('venue', 'National Stadium');
    type('category', 'SPORTS');
    type('starts-at', '2030-01-03T19:30');
    type('price', '599');
    type('seats', '0');
  };

  it('creates an event and shows it in the table', async () => {
    const requests = mockApi({
      ...listed(jazzNight),
      'POST /events': () => jsonResponse(201, cityDerby),
    });
    open();
    await row();
    await press('admin-create');
    fillIn();

    await press('event-form-submit');

    expect(await success()).toHaveTextContent('City Derby was created');
    expectNoDialog();
    expect(shownCodes()).toEqual(['DERBY-1', 'JAZZ-1']);
    expect(requests.at(-1)?.body).toMatchObject({ startsAt: '2030-01-03T14:00:00.000Z' });
  });

  it('loads the list again when creating an event got no answer', async () => {
    let events = [jazzNight];
    const requests = mockApi({
      [LIST]: () => jsonResponse(200, events),
      'POST /events': () => {
        events = [jazzNight, cityDerby];
        return noAnswer();
      },
    });
    open();
    await row();
    await press('admin-create');
    fillIn();

    await press('event-form-submit');

    expect(await screen.findByTestId('event-form-uncertain')).toHaveTextContent(
      'City Derby may have been created',
    );
    expect(await row('DERBY-1')).toBeInTheDocument();
    expect(requests.filter(({ route }) => route === 'POST /events')).toHaveLength(1);
    expect(screen.queryByTestId('toast-success')).not.toBeInTheDocument();
  });

  it('edits an event and shows the answer in its row', async () => {
    const requests = mockApi({
      ...listed(jazzNight, hamlet),
      'PUT /events/e1': () => jsonResponse(200, { ...jazzNight, price: 550 }),
    });
    open();
    await pressInRow('admin-edit');
    type('price', '550');

    await press('event-form-submit');

    expect(await success()).toHaveTextContent('Jazz Night was saved');
    expectNoDialog();
    expect(within(await row()).getByTestId('admin-cell-price')).toHaveTextContent('₹550');
    expect(requests.at(-1)?.body).toEqual({ price: 550 });
  });

  it('loads the event again after editing it was given up, because it may have worked', async () => {
    mockApi({
      ...listed(jazzNight),
      'PUT /events/e1': noAnswer,
      'GET /events/e1': () => jsonResponse(200, { ...jazzNight, price: 550 }),
    });
    open();
    await pressInRow('admin-edit');
    type('price', '550');
    await press('event-form-submit');
    await screen.findByTestId('event-form-error');

    await press('event-form-cancel');

    expectNoDialog();
    const price = within(await row()).getByTestId('admin-cell-price');
    await waitFor(() => expect(price).toHaveTextContent('₹550'));
  });

  it('shows booked seats in the row when the API refuses the old number', async () => {
    mockApi({
      ...listed(jazzNight),
      'PUT /events/e1': () =>
        errorResponse(409, 'SEATS_CHANGED', 'The available seats changed to 118 in the meantime'),
      'GET /events/e1': () => jsonResponse(200, { ...jazzNight, seatsAvailable: 118 }),
    });
    open();
    await pressInRow('admin-edit');
    type('seats', '100');

    await press('event-form-submit');

    expect(await screen.findByTestId('event-form-seats-error')).toHaveTextContent('118');
    expect(within(await row()).getByTestId('admin-cell-seats')).toHaveTextContent('118');
    expect(screen.getByTestId('event-form-seats')).toHaveValue('100');
  });

  it('adds seats to an event', async () => {
    mockApi({
      ...listed(jazzNight),
      'POST /events/e1/add-seats': () => jsonResponse(200, { ...jazzNight, seatsAvailable: 150 }),
    });
    open();
    await pressInRow('admin-add-seats');
    await userEvent.type(screen.getByTestId('add-seats-input'), '30');

    await press('add-seats-submit');

    expect(await success()).toHaveTextContent('Jazz Night now has 150 seats');
    expectNoDialog();
    expect(within(await row()).getByTestId('admin-cell-seats')).toHaveTextContent('150');
  });

  it('shows the current seats in the row when adding seats got no answer', async () => {
    mockApi({
      ...listed(jazzNight),
      'POST /events/e1/add-seats': noAnswer,
      'GET /events/e1': () => jsonResponse(200, { ...jazzNight, seatsAvailable: 150 }),
    });
    open();
    await pressInRow('admin-add-seats');
    await userEvent.type(screen.getByTestId('add-seats-input'), '30');

    await press('add-seats-submit');

    await waitFor(() =>
      expect(screen.getByTestId('add-seats-uncertain')).toHaveTextContent('Now there are 150'),
    );
    expect(within(await row()).getByTestId('admin-cell-seats')).toHaveTextContent('150');
  });

  it('deletes an event', async () => {
    mockApi({
      ...listed(jazzNight, hamlet),
      'DELETE /events/e1': () => new Response(null, { status: 204 }),
    });
    open();
    await pressInRow('admin-delete');

    await press('delete-confirm');

    expect(await success()).toHaveTextContent('Jazz Night was deleted');
    expectNoDialog();
    expect(shownCodes()).toEqual(['HAMLET-1']);
  });

  it('keeps an event that cannot be deleted because of its bookings', async () => {
    const message = 'This event has confirmed bookings, so it cannot be deleted';
    mockApi({
      ...listed(jazzNight),
      'DELETE /events/e1': () => errorResponse(409, 'EVENT_HAS_BOOKINGS', message),
    });
    open();
    await pressInRow('admin-delete');

    await press('delete-confirm');
    expect(await screen.findByTestId('delete-error')).toHaveTextContent(message);
    await press('delete-keep');

    expectNoDialog();
    expect(shownCodes()).toEqual(['JAZZ-1']);
  });

  it('shows placeholders first, and loads again after a failure', async () => {
    let answer = () => errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong');
    mockApi({ [LIST]: () => answer() });
    open();
    expect(screen.getByTestId('admin-loading')).toBeInTheDocument();

    expect(await screen.findByTestId('admin-error')).toHaveTextContent('Something went wrong');
    answer = () => jsonResponse(200, [jazzNight]);
    await userEvent.click(screen.getByTestId('admin-retry'));

    expect(await row()).toBeInTheDocument();
  });
});
