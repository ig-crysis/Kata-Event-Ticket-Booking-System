import { createApiClient } from './apiClient';
import { ApiError } from './apiError';

const fetchMock = vi.fn<typeof fetch>();

function answer(status: number, body?: unknown) {
  const text = body === undefined ? null : JSON.stringify(body);
  fetchMock.mockResolvedValueOnce(new Response(text, { status }));
}

const errorBody = (code: string, message: string, details?: object[]) => ({
  error: { code, message, details },
});

describe('API client', () => {
  let token: string | null;
  const onSessionExpired = vi.fn();
  const api = createApiClient({
    baseUrl: 'http://api.test/api',
    getToken: () => token,
    onSessionExpired,
  });

  beforeEach(() => {
    token = null;
    fetchMock.mockReset();
    onSessionExpired.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  const lastCall = () => {
    const [url, init] = fetchMock.mock.lastCall ?? [];
    return { url, method: init?.method, body: init?.body, headers: new Headers(init?.headers) };
  };

  describe('requests', () => {
    it('gets JSON from the address of the API', async () => {
      answer(200, [{ code: 'JAZZ' }]);

      await expect(api.get('/events')).resolves.toEqual([{ code: 'JAZZ' }]);

      expect(lastCall()).toMatchObject({ url: 'http://api.test/api/events', method: 'GET' });
      expect(lastCall().body).toBeUndefined();
    });

    it('encodes query values and leaves out those without a value', async () => {
      answer(200, []);

      await api.get('/events/search', {
        q: 'rock & roll',
        from: '2030-01-01T00:00:00+05:30',
        minPrice: 0,
        venue: undefined,
        category: '',
      });

      expect(lastCall().url).toBe(
        'http://api.test/api/events/search?q=rock+%26+roll&from=2030-01-01T00%3A00%3A00%2B05%3A30&minPrice=0',
      );
    });

    it.each(['post', 'put'] as const)('sends a JSON body with %s', async (method) => {
      answer(200, { id: '1' });

      await expect(api[method]('/events/1', { price: 5 })).resolves.toEqual({ id: '1' });

      expect(lastCall()).toMatchObject({ method: method.toUpperCase(), body: '{"price":5}' });
      expect(lastCall().headers.get('content-type')).toBe('application/json');
    });

    it('can post without a body and accepts an empty answer', async () => {
      answer(200, { status: 'CANCELLED' });
      await api.post('/bookings/1/cancel');
      expect(lastCall().headers.has('content-type')).toBe(false);

      answer(204);
      await expect(api.delete('/events/1')).resolves.toBeUndefined();
      expect(lastCall().method).toBe('DELETE');
    });
  });

  describe('login token', () => {
    it('is sent when there is one', async () => {
      token = 'abc';
      answer(200, []);
      await api.get('/events');
      expect(lastCall().headers.get('authorization')).toBe('Bearer abc');
    });

    it('is left out when nobody is logged in', async () => {
      answer(200, []);
      await api.get('/events');
      expect(lastCall().headers.has('authorization')).toBe(false);
    });
  });

  describe('errors', () => {
    it('become an ApiError with the code, message and details of the API', async () => {
      const details = [{ field: 'email', message: 'Email is not valid' }];
      answer(400, errorBody('VALIDATION_ERROR', 'Some fields are not valid', details));

      const error = await api.post('/auth/register', {}).catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'Some fields are not valid',
        details,
      });
    });

    it('have no details when the API sends none', async () => {
      answer(409, errorBody('SOLD_OUT', 'This event is sold out'));

      await expect(api.post('/events/1/book', { tickets: 1 })).rejects.toMatchObject({
        code: 'SOLD_OUT',
        details: [],
      });
    });

    it.each([
      ['a web page', '<html>Bad gateway</html>'],
      ['other JSON', '{"message":"nope"}'],
      ['null', 'null'],
    ])('get a plain message when the answer is %s', async (_description, text) => {
      fetchMock.mockResolvedValueOnce(new Response(text, { status: 502 }));

      await expect(api.get('/events')).rejects.toMatchObject({
        status: 502,
        code: 'UNEXPECTED_RESPONSE',
        message: 'Something went wrong. Please try again.',
      });
    });

    it('get the same message when a successful answer is not JSON', async () => {
      fetchMock.mockResolvedValueOnce(new Response('<html></html>', { status: 200 }));

      await expect(api.get('/events')).rejects.toMatchObject({ code: 'UNEXPECTED_RESPONSE' });
    });
  });

  describe('when the server cannot be reached', () => {
    const unreachable = { status: 0, code: 'NETWORK_ERROR' };
    const fail = () => fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it('a GET is tried once more after 2 seconds', async () => {
      token = 'abc';
      fail();
      answer(200, [{ code: 'JAZZ' }]);
      const events = api.get('/events');

      await vi.advanceTimersByTimeAsync(1999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);

      await expect(events).resolves.toEqual([{ code: 'JAZZ' }]);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(lastCall().headers.get('authorization')).toBe('Bearer abc');
    });

    it('a GET gives up after the second try', async () => {
      fail();
      fail();
      const refused = expect(api.get('/events')).rejects.toMatchObject({
        ...unreachable,
        message: 'The server cannot be reached. Check your connection and try again.',
      });

      await vi.advanceTimersByTimeAsync(60_000);

      await refused;
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it.each([
      ['a booking', () => api.post('/events/1/book', { tickets: 1 })],
      ['a change', () => api.put('/events/1', { price: 5 })],
      ['a deletion', () => api.delete('/events/1')],
    ])('%s is never sent twice, because the first try may have arrived', async (_name, send) => {
      fail();
      const refused = expect(send()).rejects.toMatchObject(unreachable);

      await vi.advanceTimersByTimeAsync(60_000);

      await refused;
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('an error from the server is not a reason to try again', async () => {
      answer(500, errorBody('INTERNAL_ERROR', 'Something went wrong'));
      const refused = expect(api.get('/events')).rejects.toMatchObject({ status: 500 });

      await vi.advanceTimersByTimeAsync(60_000);

      await refused;
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('expired session', () => {
    it('is reported with the refused token, and the request still fails', async () => {
      token = 'old';
      answer(401, errorBody('UNAUTHORIZED', 'Invalid or expired token'));

      await expect(api.get('/bookings/me')).rejects.toMatchObject({ status: 401 });

      expect(onSessionExpired).toHaveBeenCalledExactlyOnceWith('old');
    });

    it('is not reported for a wrong password, also when someone is still logged in', async () => {
      token = 'abc';
      answer(401, errorBody('INVALID_CREDENTIALS', 'Invalid email or password'));

      await expect(api.post('/auth/login', {})).rejects.toMatchObject({
        code: 'INVALID_CREDENTIALS',
      });

      expect(onSessionExpired).not.toHaveBeenCalled();
    });

    it('is not reported for other errors', async () => {
      token = 'abc';
      answer(403, errorBody('FORBIDDEN', 'Only admins can do this'));

      await expect(api.delete('/events/1')).rejects.toMatchObject({ status: 403 });

      expect(onSessionExpired).not.toHaveBeenCalled();
    });
  });
});
