import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';

import { App } from '../App';
import { errorResponse, jsonResponse, storeSession, userSession } from '../test/sessions';

const fetchMock = vi.fn<typeof fetch>();

const heading = () => screen.getByRole('heading', { level: 1 });
const submit = () => screen.getByTestId('register-submit');
const sentBody = () => JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as unknown;

function openPage(): UserEvent {
  window.history.replaceState(null, '', '/register');
  render(<App />);
  return userEvent.setup();
}

async function fillIn(user: UserEvent, changes: Record<string, string> = {}) {
  const values = {
    Name: 'Asha Rao',
    Email: 'asha@example.com',
    Password: 'a password',
    'Repeat password': 'a password',
    ...changes,
  };
  for (const [label, value] of Object.entries(values)) {
    if (value) await user.type(screen.getByLabelText(label), value);
  }
}

describe('RegisterPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(200, []))); // For the events.
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('creates the account, logs in and opens the events', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(201, userSession));
    const user = openPage();
    await fillIn(user, { Name: ' Asha Rao ', Email: ' asha@example.com ' });

    await user.click(submit());

    expect(await screen.findByTestId('user-menu-button')).toHaveTextContent('Asha Rao');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Upcoming events');
    expect(window.location.pathname).toBe('/');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('http://api.test/api/auth/register');
    expect(sentBody()).toEqual({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'a password',
    });
  });

  it('shows what is wrong without asking the server, and goes to the first mistake', async () => {
    const user = openPage();
    await fillIn(user, { Email: 'asha', Password: 'short', 'Repeat password': 'shorter' });

    await user.click(submit());

    expect(screen.queryByTestId('register-name-error')).not.toBeInTheDocument();
    expect(screen.getByTestId('register-email-error')).toHaveTextContent('Email is not valid');
    expect(screen.getByTestId('register-password-error')).toHaveTextContent(
      'Password must have at least 8 characters',
    );
    expect(screen.getByTestId('register-confirm-password-error')).toHaveTextContent(
      'The passwords do not match',
    );
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('removes a mistake when that field changes', async () => {
    const user = openPage();
    await user.click(submit());

    await user.type(screen.getByLabelText('Name'), 'A');

    expect(screen.queryByTestId('register-name-error')).not.toBeInTheDocument();
    expect(screen.getByTestId('register-email-error')).toBeInTheDocument();
  });

  it('notices that the passwords match when the first one is corrected', async () => {
    const user = openPage();
    await fillIn(user, { Password: 'a passwor' });
    await user.click(submit());
    expect(screen.getByTestId('register-confirm-password-error')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Password'), 'd');

    expect(screen.queryByTestId('register-confirm-password-error')).not.toBeInTheDocument();
  });

  it('says at the email field that the address is taken', async () => {
    fetchMock.mockResolvedValueOnce(
      errorResponse(409, 'EMAIL_TAKEN', 'This email is already registered'),
    );
    const user = openPage();
    await fillIn(user);

    await user.click(submit());

    expect(await screen.findByTestId('register-email-error')).toHaveTextContent(
      'This email is already registered',
    );
    expect(screen.getByLabelText('Email')).toHaveFocus();
    expect(screen.getByLabelText('Name')).toHaveValue('Asha Rao');
    expect(screen.queryByTestId('register-error')).not.toBeInTheDocument();
  });

  it('shows the mistakes that only the server found at their fields', async () => {
    fetchMock.mockResolvedValueOnce(
      errorResponse(400, 'VALIDATION_ERROR', 'Invalid input', [
        { field: 'name', message: 'Name contains an invalid character' },
      ]),
    );
    const user = openPage();
    await fillIn(user);

    await user.click(submit());

    expect(await screen.findByTestId('register-name-error')).toHaveTextContent(
      'Name contains an invalid character',
    );
    expect(screen.getByLabelText('Name')).toHaveFocus();
  });

  it('shows other problems above the form, until the next try', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fetchMock.mockReturnValueOnce(new Promise(() => undefined));
    const user = openPage();
    await fillIn(user);

    await user.click(submit());
    expect(await screen.findByRole('alert')).toHaveTextContent('The server cannot be reached');
    expect(screen.getByTestId('register-error')).toBeInTheDocument();

    await user.click(submit());
    expect(screen.queryByTestId('register-error')).not.toBeInTheDocument();
  });

  it('can be used with the keyboard, and sends the form only once', async () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    const user = openPage();
    screen.getByLabelText('Name').focus();
    await user.keyboard('Asha Rao{Tab}asha@example.com{Tab}a password{Tab}a password{Enter}');

    expect(submit()).toHaveAttribute('aria-busy', 'true');

    await user.keyboard('{Enter}');
    await user.click(submit());

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('helps password managers', () => {
    openPage();

    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  });

  it('leads to the login page', async () => {
    const user = openPage();

    await user.click(screen.getByTestId('register-login-link'));

    expect(heading()).toHaveTextContent('Log in');
  });

  it('sends people who are logged in to the events', () => {
    storeSession(userSession);
    openPage();

    expect(heading()).toHaveTextContent('Upcoming events');
  });
});
