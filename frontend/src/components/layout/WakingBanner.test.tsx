import { act, render, screen } from '@testing-library/react';

import { api } from '../../lib/api';
import { jsonResponse } from '../../test/sessions';
import { WakingBanner } from './WakingBanner';

describe('WakingBanner', () => {
  const fetchMock = vi.fn<typeof fetch>();
  const banner = () => screen.queryByTestId('waking-banner');
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  /** The server answers each request when the returned function is called. */
  function answerLater(): (response: Response) => Promise<void> {
    let answer: (response: Response) => void = () => undefined;
    fetchMock.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    return (response) =>
      act(async () => {
        answer(response);
        await vi.advanceTimersByTimeAsync(0);
      });
  }

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    render(<WakingBanner />);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('appears when a request takes longer than 3 seconds, until the answer comes', async () => {
    const answer = answerLater();
    void api.get('/events');

    await wait(2999);
    expect(banner()).not.toBeInTheDocument();
    await wait(1);
    expect(banner()).toHaveTextContent('Waking up the server…');
    expect(screen.getByRole('status')).toContainElement(banner());

    await answer(jsonResponse(200, []));
    expect(banner()).not.toBeInTheDocument();
  });

  it('never appears for a quick answer', async () => {
    const answer = answerLater();
    void api.get('/events');
    await wait(1000);
    await answer(jsonResponse(200, []));

    await wait(10_000);

    expect(banner()).not.toBeInTheDocument();
  });

  it('also appears for a slow login, and goes away when it fails', async () => {
    const answer = answerLater();
    const login = api.post('/auth/login', {}).catch(() => undefined);
    await wait(3000);
    expect(banner()).toBeInTheDocument();

    await answer(
      jsonResponse(401, { error: { code: 'INVALID_CREDENTIALS', message: 'Wrong password' } }),
    );
    await login;

    expect(banner()).not.toBeInTheDocument();
  });

  it('stays until the last slow request is answered', async () => {
    const answerFirst = answerLater();
    const answerSecond = answerLater();
    void api.get('/events');
    void api.get('/bookings/me');
    await wait(3000);

    await answerFirst(jsonResponse(200, []));
    expect(banner()).toBeInTheDocument();
    await answerSecond(jsonResponse(200, []));
    expect(banner()).not.toBeInTheDocument();
  });

  it('counts the time of a retry too', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const answer = answerLater();
    void api.get('/events');

    await wait(3000);
    expect(banner()).toBeInTheDocument();
    await answer(jsonResponse(200, []));
    expect(banner()).not.toBeInTheDocument();
  });
});
