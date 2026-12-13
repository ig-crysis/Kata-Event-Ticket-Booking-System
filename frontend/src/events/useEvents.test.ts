import { act, renderHook, waitFor } from '@testing-library/react';

import { jazzNight } from '../test/events';
import { errorResponse, jsonResponse } from '../test/sessions';
import { NO_FILTERS } from './filters';
import { useEvents } from './useEvents';

const fetchMock = vi.fn<typeof fetch>();

const search = (q: string) => ({ ...NO_FILTERS, q });
const rockNight = { ...jazzNight, id: 'e2', code: 'ROCK-1', name: 'Rock Night' };

/** Leaves every request open until the test answers it. */
function holdAnswers() {
  const answers: ((response: Response) => void)[] = [];
  fetchMock.mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
  return (index: number, response: Response) =>
    act(async () => {
      answers[index]?.(response);
      await new Promise((resolve) => setTimeout(resolve));
    });
}

const renderSearch = (q: string) =>
  renderHook((filters) => useEvents(filters), { initialProps: search(q) });

describe('useEvents', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('loads the events that match the filters', async () => {
    const answer = holdAnswers();
    const { result } = renderSearch('jazz & blues');
    expect(result.current).toMatchObject({ events: null, error: null, isLoading: true });
    expect(fetchMock.mock.lastCall?.[0]).toBe('http://api.test/api/events/search?q=jazz+%26+blues');

    await answer(0, jsonResponse(200, [jazzNight]));

    expect(result.current).toMatchObject({ events: [jazzNight], error: null, isLoading: false });
  });

  it('never lets an older, slower answer replace a newer one', async () => {
    const answer = holdAnswers();
    const { result, rerender } = renderSearch('j');
    rerender(search('rock'));
    await answer(1, jsonResponse(200, [rockNight]));

    await answer(0, jsonResponse(200, [jazzNight]));

    expect(result.current).toMatchObject({ events: [rockNight], isLoading: false });
  });

  it('ignores an older answer that comes first, and an older failure', async () => {
    const answer = holdAnswers();
    const { result, rerender } = renderSearch('j');
    rerender(search('ro'));
    rerender(search('rock'));

    await answer(0, jsonResponse(200, [jazzNight]));
    await answer(1, errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong'));
    expect(result.current).toMatchObject({ events: null, error: null, isLoading: true });

    await answer(2, jsonResponse(200, [rockNight]));
    expect(result.current).toMatchObject({ events: [rockNight], isLoading: false });
  });

  it('keeps the old events while new ones are loading', async () => {
    const answer = holdAnswers();
    const { result, rerender } = renderSearch('j');
    await answer(0, jsonResponse(200, [jazzNight]));

    rerender(search('rock'));

    expect(result.current).toMatchObject({ events: [jazzNight], isLoading: true });
  });

  it('does not ask again when nothing changed', async () => {
    const answer = holdAnswers();
    const { rerender } = renderSearch('jazz');
    await answer(0, jsonResponse(200, [jazzNight]));

    rerender(search('jazz')); // Equal filters in a new object.

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('loads one event again, and an older answer never replaces a newer one', async () => {
    const answer = holdAnswers();
    const { result } = renderSearch('night');
    await answer(0, jsonResponse(200, [jazzNight, rockNight]));
    act(() => result.current.reloadEvent('e1'));
    act(() => result.current.reloadEvent('e1'));
    expect(fetchMock.mock.lastCall?.[0]).toBe('http://api.test/api/events/e1');

    await answer(2, jsonResponse(200, { ...jazzNight, seatsAvailable: 5 }));
    await answer(1, jsonResponse(200, { ...jazzNight, seatsAvailable: 9 }));

    expect(result.current.events).toEqual([{ ...jazzNight, seatsAvailable: 5 }, rockNight]);
  });

  it('replaces, adds and removes an event', async () => {
    const answer = holdAnswers();
    const { result } = renderSearch('night');
    await answer(0, jsonResponse(200, [jazzNight]));

    act(() => result.current.putEvent({ ...jazzNight, price: 1 }));
    act(() => result.current.putEvent(rockNight));
    expect(result.current.events).toEqual([{ ...jazzNight, price: 1 }, rockNight]);

    act(() => result.current.removeEvent('e1'));
    expect(result.current.events).toEqual([rockNight]);
  });

  it('ignores the answer of a reload that started before the event was saved', async () => {
    const answer = holdAnswers();
    const { result } = renderSearch('night');
    await answer(0, jsonResponse(200, [jazzNight]));
    act(() => result.current.reloadEvent('e1'));
    act(() => result.current.putEvent({ ...jazzNight, price: 1 }));

    await answer(1, jsonResponse(200, jazzNight));

    expect(result.current.events).toEqual([{ ...jazzNight, price: 1 }]);
  });

  it('keeps an event that cannot be loaded again', async () => {
    const answer = holdAnswers();
    const { result } = renderSearch('night');
    await answer(0, jsonResponse(200, [jazzNight]));
    act(() => result.current.takeSeats('e1', 20));

    act(() => result.current.reloadEvent('e1'));
    await answer(1, errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong'));

    expect(result.current).toMatchObject({
      events: [{ ...jazzNight, seatsAvailable: 100 }],
      error: null,
    });
  });

  it('says why it failed and can try again', async () => {
    fetchMock.mockResolvedValueOnce(errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong'));
    const { result } = renderSearch('jazz');
    await waitFor(() => expect(result.current.error).toBe('Something went wrong'));
    expect(result.current).toMatchObject({ events: null, isLoading: false });
    fetchMock.mockResolvedValueOnce(jsonResponse(200, [jazzNight]));

    act(() => result.current.retry());

    expect(result.current).toMatchObject({ error: null, isLoading: true });
    await waitFor(() => expect(result.current.events).toEqual([jazzNight]));
  });
});
