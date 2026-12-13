import { render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';

import { App } from '../App';
import {
  adminSession,
  errorResponse,
  jsonResponse,
  storeSession,
  userSession,
} from '../test/sessions';

const fetchMock = vi.fn<typeof fetch>();

const heading = () => screen.getByRole('heading', { level: 1 });
const submit = () => screen.getByTestId('login-submit');
const address = () => window.location.pathname + window.location.search;

function open(path: string): UserEvent {
  window.history.replaceState(null, '', path);
  render(<App />);
  return userEvent.setup();
}

async function logIn(user: UserEvent) {
  fetchMock.mockResolvedValueOnce(jsonResponse(200, userSession));
  await user.type(screen.getByLabelText('Email'), 'asha@example.com');
  await user.type(screen.getByLabelText('Password'), 'a password');
  await user.click(submit());
  // The navigation changes a moment before the next page is there, so wait for both.
  await screen.findByTestId('user-menu-button');
  await screen.findByRole('heading', { level: 1 });
}

describe('LoginPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(200, []))); // For the events.
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('logs in and opens the events', async () => {
    await logIn(open('/login'));

    expect(heading()).toHaveTextContent('Upcoming events');
    expect(screen.getByTestId('user-menu-button')).toHaveTextContent('Asha Rao');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://api.test/api/auth/login');
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      email: 'asha@example.com',
      password: 'a password',
    });
  });

  it('returns to the page that the person wanted', async () => {
    const user = open('/bookings?page=2#latest');
    expect(heading()).toHaveTextContent('Log in');

    await logIn(user);

    expect(heading()).toHaveTextContent('My bookings');
    expect(address()).toBe('/bookings?page=2');
    expect(window.location.hash).toBe('#latest');
  });

  it('still knows that page after a look at the register page', async () => {
    const user = open('/bookings');
    await user.click(screen.getByTestId('login-register-link'));
    await user.click(screen.getByTestId('register-login-link'));

    await logIn(user);

    expect(address()).toBe('/bookings');
  });

  it('asks for both values without asking the server', async () => {
    const user = open('/login');

    await user.click(submit());

    expect(screen.getByTestId('login-email-error')).toHaveTextContent('Email is required');
    expect(screen.getByTestId('login-password-error')).toHaveTextContent('Password is required');
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'INVALID_CREDENTIALS', 'Invalid email or password'],
    [429, 'TOO_MANY_REQUESTS', 'Too many attempts, please try again in 15 minutes'],
  ])('shows the answer %i above the form', async (status, code, message) => {
    const user = open('/login');
    fetchMock.mockResolvedValueOnce(errorResponse(status, code, message));
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByTestId('login-error')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('asha@example.com');
    expect(submit()).not.toHaveAttribute('aria-busy');
    expect(localStorage).toHaveLength(0);
  });

  it('shows that it is busy', async () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    const user = open('/login');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');

    await user.type(screen.getByLabelText('Password'), 'a password{Enter}{Enter}');

    expect(submit()).toHaveAttribute('aria-busy', 'true');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('helps password managers', () => {
    open('/login');

    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password');
  });

  it('sends people who are logged in to the events', () => {
    storeSession(userSession);
    open('/login');

    expect(address()).toBe('/');
  });

  it.each([
    ['/bookings', userSession],
    ['/admin', adminSession],
  ])('opens the events for the next person after a logout on %s', async (path, session) => {
    storeSession(session);
    const user = open(path);
    await user.click(screen.getByTestId('user-menu-button'));
    await user.click(screen.getByTestId('logout-button'));
    expect(address()).toBe('/login');

    await logIn(user);

    await waitFor(() => expect(address()).toBe('/'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
