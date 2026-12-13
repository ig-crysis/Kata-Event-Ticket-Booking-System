import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from '../App';
import type { TicketEvent } from '../events/event';
import { jazzNight } from '../test/events';
import { errorResponse, jsonResponse, storeSession, userSession } from '../test/sessions';

const rockNight: TicketEvent = {
  ...jazzNight,
  id: 'e2',
  code: 'ROCK-1',
  name: 'Rock Night',
  startsAt: '2030-02-01T14:00:00.000Z',
  price: 100,
};

const fetchMock = vi.fn<typeof fetch>();

function open(path = '/') {
  storeSession(userSession);
  window.history.replaceState(null, '', path);
  render(<App />);
}

const answerWith = (...events: TicketEvent[]) =>
  fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(200, events)));
const lastQuery = () =>
  Object.fromEntries(new URL(String(fetchMock.mock.lastCall?.[0])).searchParams);
const query = () => Object.fromEntries(new URLSearchParams(window.location.search));
const shownCodes = () => screen.queryAllByTestId('event-code').map((code) => code.textContent);

describe('EventsPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    answerWith(jazzNight, rockNight);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  describe('list', () => {
    it('shows placeholders, then the events', async () => {
      open();
      expect(screen.getByTestId('events-loading')).toBeInTheDocument();

      expect(await screen.findByTestId('event-card-JAZZ-1')).toHaveTextContent('Jazz Night');

      expect(shownCodes()).toEqual(['JAZZ-1', 'ROCK-1']);
      expect(screen.getByTestId('events-count')).toHaveTextContent('2 events');
      expect(screen.queryByTestId('events-loading')).not.toBeInTheDocument();
      expect(new URL(String(fetchMock.mock.lastCall?.[0])).pathname).toBe('/api/events/search');
    });

    it('says when there are no events at all', async () => {
      answerWith();
      open();

      expect(await screen.findByTestId('events-empty')).toHaveTextContent('No upcoming events');
      expect(screen.queryByTestId('events-empty-clear')).not.toBeInTheDocument();
    });

    it('explains a failure and tries again', async () => {
      fetchMock.mockResolvedValueOnce(errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong'));
      open();
      const problem = await screen.findByTestId('events-error');
      expect(problem).toHaveTextContent('Something went wrong');

      await userEvent.click(screen.getByTestId('events-retry'));

      expect(await screen.findByTestId('event-card-JAZZ-1')).toBeInTheDocument();
      expect(screen.queryByTestId('events-error')).not.toBeInTheDocument();
    });

    it('can be sorted by price', async () => {
      open();
      await screen.findByTestId('event-card-JAZZ-1');

      await userEvent.selectOptions(screen.getByLabelText('Sort by'), 'Price: low to high');

      await waitFor(() => expect(shownCodes()).toEqual(['ROCK-1', 'JAZZ-1']));
      expect(query()).toEqual({ sort: 'price' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('notices that an event starts while the page is open', async () => {
      vi.useFakeTimers({ now: Date.parse(jazzNight.startsAt) - 60_000 });
      open();
      await act(() => vi.advanceTimersByTimeAsync(0));
      const card = screen.getByTestId('event-card-JAZZ-1');
      expect(within(card).queryByTestId('event-state')).not.toBeInTheDocument();

      await act(() => vi.advanceTimersByTimeAsync(60_000));

      expect(within(card).getByTestId('event-state')).toHaveTextContent('Started');
      const other = screen.getByTestId('event-card-ROCK-1');
      expect(within(other).queryByTestId('event-state')).not.toBeInTheDocument();
    });
  });

  it('turns "Book" off at the moment the event starts', async () => {
    vi.useFakeTimers({ now: Date.parse(jazzNight.startsAt) - 24_000 });
    open();
    await act(() => vi.advanceTimersByTimeAsync(0));
    const button = within(screen.getByTestId('event-card-JAZZ-1')).getByTestId('book-button');

    await act(() => vi.advanceTimersByTimeAsync(23_999));
    expect(button).toBeEnabled();

    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(button).toBeDisabled();
  });

  describe('search', () => {
    it('waits until the person stops typing', async () => {
      vi.useFakeTimers();
      open();
      await act(() => vi.advanceTimersByTimeAsync(0));

      for (const value of ['j', 'ja', 'jazz']) {
        fireEvent.change(screen.getByLabelText('Search by name'), { target: { value } });
        await act(() => vi.advanceTimersByTimeAsync(299));
      }
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(query()).toEqual({});

      await act(() => vi.advanceTimersByTimeAsync(1));

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(lastQuery()).toEqual({ q: 'jazz' });
      expect(query()).toEqual({ q: 'jazz' });
    });

    it('keeps what is typed while the results change', async () => {
      open();
      const input = screen.getByLabelText('Search by name');
      await userEvent.type(input, 'jaz');
      await waitFor(() => expect(query()).toEqual({ q: 'jaz' }));
      expect(input).toHaveValue('jaz');

      await userEvent.type(input, 'z night ');

      await waitFor(() => expect(query()).toEqual({ q: 'jazz night ' }));
      expect(input).toHaveValue('jazz night ');
    });

    it('starts at once with Enter', async () => {
      vi.useFakeTimers();
      open();
      const input = screen.getByLabelText('Search by name');

      fireEvent.change(input, { target: { value: 'jazz' } });
      fireEvent.submit(screen.getByRole('search'));
      await act(() => vi.advanceTimersByTimeAsync(0));

      expect(lastQuery()).toEqual({ q: 'jazz' });
    });
  });

  describe('filters', () => {
    it('are combined in the web address and in the request', async () => {
      vi.stubEnv('TZ', 'Asia/Kolkata');
      open('/?sort=price');

      await userEvent.selectOptions(screen.getByLabelText('Category'), 'Concert');
      await userEvent.type(screen.getByLabelText('Venue'), 'hall');
      await userEvent.type(screen.getByLabelText('From'), '2030-01-05');
      await userEvent.type(screen.getByLabelText('To'), '2030-01-31');
      await userEvent.type(screen.getByLabelText('Lowest price'), '100');
      await userEvent.type(screen.getByLabelText('Highest price'), '499.5');

      await waitFor(() =>
        expect(query()).toEqual({
          sort: 'price',
          category: 'CONCERT',
          venue: 'hall',
          from: '2030-01-05',
          to: '2030-01-31',
          minPrice: '100',
          maxPrice: '499.5',
        }),
      );
      await waitFor(() =>
        expect(lastQuery()).toEqual({
          category: 'CONCERT',
          venue: 'hall',
          from: '2030-01-04T18:30:00.000Z',
          to: '2030-01-31T18:29:59.999Z',
          minPrice: '100',
          maxPrice: '499.5',
        }),
      );
    });

    it('come from the web address when the page opens', () => {
      open('/?q=jazz&category=CONCERT&minPrice=100');

      expect(screen.getByLabelText('Search by name')).toHaveValue('jazz');
      expect(screen.getByLabelText('Category')).toHaveValue('CONCERT');
      expect(screen.getByLabelText('Lowest price')).toHaveValue(100);
      expect(lastQuery()).toEqual({ q: 'jazz', category: 'CONCERT', minPrice: '100' });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('follow the web address when it changes', async () => {
      open('/?q=jazz');

      await userEvent.click(screen.getByTestId('nav-events'));

      await waitFor(() => expect(screen.getByLabelText('Search by name')).toHaveValue(''));
      expect(lastQuery()).toEqual({});
    });

    it('can be cleared, also while something is typed, and keep the order', async () => {
      open('/?q=jazz&category=CONCERT&sort=price');
      await userEvent.type(screen.getByLabelText('Venue'), 'hall');

      await userEvent.click(screen.getByTestId('clear-filters'));

      await waitFor(() => expect(query()).toEqual({ sort: 'price' }));
      expect(screen.getByLabelText('Search by name')).toHaveValue('');
      expect(screen.getByLabelText('Venue')).toHaveValue('');
      expect(lastQuery()).toEqual({});
      expect(screen.queryByTestId('clear-filters')).not.toBeInTheDocument();
      // Nothing that was typed before comes back later.
      await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
      expect(query()).toEqual({ sort: 'price' });
    });

    it('say when nothing matches, and can be cleared there', async () => {
      answerWith();
      open('/?q=opera');
      expect(await screen.findByTestId('events-empty')).toHaveTextContent(
        'No events match your filters',
      );
      answerWith(jazzNight);

      await userEvent.click(screen.getByTestId('events-empty-clear'));

      expect(await screen.findByTestId('event-card-JAZZ-1')).toBeInTheDocument();
      expect(query()).toEqual({});
    });

    it('explain a wrong limit and still use the others', async () => {
      open('/?minPrice=500');

      await userEvent.type(screen.getByLabelText('Highest price'), '100');
      await userEvent.type(screen.getByLabelText('Search by name'), 'jazz');

      expect(screen.getByTestId('filter-max-price-error')).toHaveTextContent(
        'This is below the lowest price',
      );
      await waitFor(() => expect(query()).toEqual({ minPrice: '500', q: 'jazz' }));
      expect(screen.getByLabelText('Highest price')).toHaveValue(100);

      await userEvent.clear(screen.getByLabelText('Lowest price'));
      await waitFor(() => expect(query()).toEqual({ maxPrice: '100', q: 'jazz' }));
    });

    it('are behind a button on a phone, which says how many are in use', async () => {
      open('/?q=jazz&category=CONCERT&minPrice=100');
      const button = screen.getByTestId('filters-button');
      expect(button).toHaveTextContent('Filters (2)');
      expect(button).toHaveAttribute('aria-expanded', 'false');

      await userEvent.click(button);

      expect(button).toHaveAttribute('aria-expanded', 'true');
      expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).toContainElement(
        screen.getByLabelText('Venue'),
      );
    });
  });
});
