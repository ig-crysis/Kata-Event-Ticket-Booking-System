import { act, render, renderHook, screen } from '@testing-library/react';

import { api } from '../lib/api';
import { adminSession, jsonResponse, storeSession, userSession } from '../test/sessions';
import { ToastProvider } from '../toast/ToastProvider';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './authContext';

const fetchMock = vi.fn<typeof fetch>();

function renderAuth() {
  return renderHook(() => useAuth(), {
    wrapper: ({ children }) => (
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
      </ToastProvider>
    ),
  });
}

const stored = () => localStorage.getItem('tearline.session');

describe('AuthProvider', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('starts without a user', () => {
    expect(renderAuth().result.current).toMatchObject({ user: null, isAdmin: false });
  });

  it('remembers the user after a reload', () => {
    storeSession(userSession);

    expect(renderAuth().result.current).toMatchObject({ user: userSession.user, isAdmin: false });
  });

  it('knows an admin', () => {
    storeSession(adminSession);

    expect(renderAuth().result.current.isAdmin).toBe(true);
  });

  it.each(['not json', 'null', '{}', '{"token":"abc"}', '{"user":{"name":"Asha"}}'])(
    'treats the damaged session %s as logged out',
    (text) => {
      storeSession(userSession);
      const { result } = renderAuth();
      expect(result.current.user).toEqual(userSession.user);

      localStorage.setItem('tearline.session', text);
      act(() => void window.dispatchEvent(new StorageEvent('storage')));

      expect(result.current.user).toBeNull();
    },
  );

  it.each([
    ['login', '/auth/login', { email: 'asha@example.com', password: 'a password' }],
    [
      'register',
      '/auth/register',
      { name: 'Asha Rao', email: 'asha@example.com', password: 'a password' },
    ],
  ] as const)('%s stores the user and the token', async (action, path, input) => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, userSession));
    const { result } = renderAuth();

    await act(() => result.current[action](input as never));

    expect(fetchMock.mock.lastCall?.[0]).toBe(`http://api.test/api${path}`);
    expect(JSON.parse(String(fetchMock.mock.lastCall?.[1]?.body))).toEqual(input);
    expect(result.current.user).toEqual(userSession.user);
    expect(JSON.parse(stored() ?? 'null')).toEqual(userSession);
  });

  it('stays logged out and passes the error on when the login fails', async () => {
    const error = { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' };
    fetchMock.mockResolvedValueOnce(jsonResponse(401, { error }));
    const { result } = renderAuth();

    await expect(result.current.login({ email: 'a@b.c', password: 'wrong' })).rejects.toMatchObject(
      error,
    );

    expect(result.current.user).toBeNull();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('forgets the user on logout', () => {
    storeSession(userSession);
    const { result } = renderAuth();

    act(() => result.current.logout());

    expect(result.current.user).toBeNull();
    expect(stored()).toBeNull();
  });

  it('follows a logout in another tab', () => {
    storeSession(userSession);
    const { result } = renderAuth();

    localStorage.clear();
    act(() => void window.dispatchEvent(new StorageEvent('storage')));

    expect(result.current.user).toBeNull();
  });

  describe('when the API refuses the token', () => {
    const refuse = () =>
      jsonResponse(401, { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } });

    it('logs out and says why', async () => {
      storeSession(userSession);
      fetchMock.mockResolvedValueOnce(refuse());
      const { result } = renderAuth();

      await act(() => api.get('/bookings/me').catch(() => undefined));

      expect(new Headers(fetchMock.mock.lastCall?.[1]?.headers).get('authorization')).toBe(
        'Bearer user-token',
      );
      expect(result.current.user).toBeNull();
      expect(stored()).toBeNull();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Your session has expired. Log in again.',
      );
    });

    it('keeps a newer session that started while the request was on its way', async () => {
      storeSession(userSession);
      const { result } = renderAuth();
      let answer: (response: Response) => void = () => undefined;
      fetchMock.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
      const oldRequest = api.get('/bookings/me').catch(() => undefined);

      storeSession(adminSession);
      act(() => void window.dispatchEvent(new StorageEvent('storage')));
      await act(async () => {
        answer(refuse());
        await oldRequest;
      });

      expect(result.current.user).toEqual(adminSession.user);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});

it('useAuth explains what is missing without a provider', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const Example = () => <>{useAuth().user?.name}</>;

  expect(() => render(<Example />)).toThrow('useAuth needs an AuthProvider around it');
});
