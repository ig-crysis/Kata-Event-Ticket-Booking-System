import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from '../App';
import type { TicketEvent } from '../events/event';
import { jazzNight } from '../test/events';
import { mockApi } from '../test/mockApi';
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
