import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { App } from './App';
import type { Session } from './auth/session';
import { api } from './lib/api';
import { adminSession, jsonResponse, storeSession, userSession } from './test/sessions';

function renderApp(path: string, session?: Session) {
  if (session) storeSession(session);
  window.history.replaceState(null, '', path);
  render(<App />);
}

const heading = () => screen.getByRole('heading', { level: 1 });
const navLinks = () =>
  within(screen.getByRole('navigation'))
    .getAllByRole('link')
    .map((link) => link.textContent);

// The events page loads its events when it opens.
beforeEach(() => {
  vi.stubGlobal('fetch', () => Promise.resolve(jsonResponse(200, [])));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('pages', () => {
  it.each([
    ['/', 'Upcoming events', 'events-page'],
    ['/bookings', 'My bookings', 'bookings-page'],
    ['/admin', 'Manage events', 'admin-page'],
  ])('%s shows "%s" to an admin', (path, title, testId) => {
    renderApp(path, adminSession);

    expect(heading()).toHaveTextContent(title);
    expect(document.title).toBe(`${title} | Tearline`);
    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });

  it.each([
    ['/login', 'Log in'],
    ['/register', 'Create an account'],
  ])('%s shows "%s" to a visitor', (path, title) => {
    renderApp(path);

    expect(heading()).toHaveTextContent(title);
  });

  it.each(['/', '/bookings', '/admin'])('%s sends a visitor to the login page', (path) => {
    renderApp(path);

    expect(heading()).toHaveTextContent('Log in');
    expect(window.location.pathname).toBe('/login');
  });

  it('an unknown address leads back to the events', async () => {
    renderApp('/no/such/page', userSession);
    expect(heading()).toHaveTextContent('Page not found');

    await userEvent.click(screen.getByTestId('not-found-home'));

    expect(heading()).toHaveTextContent('Upcoming events');
  });

  it('have a header, a main part and a footer', () => {
    renderApp('/login');

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('show when the server is waking up', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', () => new Promise(() => undefined));
    renderApp('/login');

    void api.get('/events');
    await act(() => vi.advanceTimersByTimeAsync(3000));

    expect(screen.getByTestId('waking-banner')).toBeInTheDocument();
  });

  it('let keyboard users skip the navigation', async () => {
    renderApp('/login');

    await userEvent.tab();

    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'content');
  });
});

describe('navigation', () => {
  it('offers visitors to log in or create an account', () => {
    renderApp('/login');

    expect(navLinks()).toEqual(['Log in', 'Create account']);
    expect(screen.queryByTestId('user-menu-button')).not.toBeInTheDocument();
  });

  it('shows a user the events and their bookings, but not the admin pages', () => {
    renderApp('/', userSession);

    expect(navLinks()).toEqual(['Events', 'My bookings']);
  });

  it('shows an admin the admin pages too', () => {
    renderApp('/', adminSession);

    expect(navLinks()).toEqual(['Events', 'My bookings', 'Admin']);
  });

  it('marks the current page only', async () => {
    renderApp('/', userSession);
    await userEvent.click(screen.getByTestId('nav-bookings'));

    expect(heading()).toHaveTextContent('My bookings');
    expect(screen.getByTestId('nav-bookings')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-events')).not.toHaveAttribute('aria-current');
  });

  it('goes to the events with the logo', async () => {
    renderApp('/bookings', userSession);

    await userEvent.click(screen.getByTestId('nav-logo'));

    expect(heading()).toHaveTextContent('Upcoming events');
  });
});

describe('user menu', () => {
  const button = () => screen.getByTestId('user-menu-button');

  it('shows who is logged in', async () => {
    renderApp('/', userSession);
    expect(button()).toHaveTextContent('Asha Rao');
    expect(button()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('user-menu')).not.toBeInTheDocument();

    await userEvent.click(button());

    expect(button()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('user-menu')).toHaveTextContent('asha@example.com');
  });

  it('logs out', async () => {
    renderApp('/bookings', userSession);
    await userEvent.click(button());

    await userEvent.click(screen.getByTestId('logout-button'));

    expect(heading()).toHaveTextContent('Log in');
    expect(navLinks()).toEqual(['Log in', 'Create account']);
    expect(localStorage).toHaveLength(0);
  });

  it('closes with Esc and gives the focus back', async () => {
    renderApp('/', userSession);
    await userEvent.click(button());
    await userEvent.tab();
    expect(screen.getByTestId('logout-button')).toHaveFocus();

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByTestId('user-menu')).not.toBeInTheDocument();
    expect(button()).toHaveFocus();
  });

  it('closes with a click elsewhere', async () => {
    renderApp('/', userSession);
    await userEvent.click(button());

    await userEvent.click(heading());

    expect(screen.queryByTestId('user-menu')).not.toBeInTheDocument();
  });
});

describe('mobile menu', () => {
  const button = () => screen.getByTestId('mobile-menu-button');

  it('opens and closes', async () => {
    renderApp('/', userSession);
    expect(button()).toHaveAccessibleName('Menu');
    expect(button()).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(button().getAttribute('aria-controls') ?? '')).toContainElement(
      screen.getByTestId('nav-bookings'),
    );

    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes after choosing a page', async () => {
    renderApp('/', userSession);
    await userEvent.click(button());

    await userEvent.click(screen.getByTestId('nav-bookings'));

    expect(button()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes with Esc', async () => {
    renderApp('/', userSession);
    await userEvent.click(button());

    await userEvent.keyboard('{Escape}');

    expect(button()).toHaveAttribute('aria-expanded', 'false');
    expect(button()).toHaveFocus();
  });
});

describe('going to another page', () => {
  const main = () => screen.getByRole('main');

  it('moves the focus to its content and starts at the top', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockReturnValue();
    renderApp('/', userSession);
    expect(main()).not.toHaveFocus();

    await userEvent.click(screen.getByTestId('nav-bookings'));

    expect(heading()).toHaveTextContent('My bookings');
    expect(main()).toHaveFocus();
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
  });

  it('leaves the position to the browser when going back', async () => {
    renderApp('/', userSession);
    await userEvent.click(screen.getByTestId('nav-bookings'));
    const scrollTo = vi.spyOn(window, 'scrollTo').mockReturnValue();

    act(() => window.history.back());

    expect(await screen.findByTestId('events-page')).toBeInTheDocument();
    expect(main()).toHaveFocus();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('keeps the focus where it is while only the query changes', async () => {
    renderApp('/', userSession);

    await userEvent.selectOptions(screen.getByTestId('sort-select'), 'price');

    expect(window.location.search).toBe('?sort=price');
    expect(screen.getByTestId('sort-select')).toHaveFocus();
  });
});
