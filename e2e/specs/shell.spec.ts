import assert from 'node:assert/strict';

import { BookingsPage } from '../pages/BookingsPage';
import { EventsPage } from '../pages/EventsPage';
import { LoginPage } from '../pages/LoginPage';
import { createUser } from '../support/api';
import { startSession, useBrowser } from '../support/browser';
import { waitForTitle, waitForVisible } from '../support/waits';

describe('App shell', () => {
  const browser = useBrowser();

  it('TC-UI-SHELL-01: the app loads', async () => {
    await new LoginPage(browser()).open();

    await waitForTitle(browser(), 'Log in | Tearline');
    await waitForVisible(browser(), 'footer');
  });

  it('TC-UI-SHELL-02: the navbar shows what the person can use', async () => {
    const loginPage = await new LoginPage(browser()).open();
    await loginPage.nav.waitUntilShown();
    assert.equal(await loginPage.nav.has('nav-logo'), true);
    assert.equal(await loginPage.nav.has('nav-login'), true);
    assert.equal(await loginPage.nav.has('nav-register'), true);
    assert.equal(await loginPage.nav.has('nav-bookings'), false);

    await startSession(browser(), await createUser('Asha Rao'));
    const eventsPage = await new EventsPage(browser()).open();
    assert.equal(await eventsPage.nav.userName(), 'Asha Rao');
    assert.equal(await eventsPage.nav.has('nav-events'), true);
    assert.equal(await eventsPage.nav.has('nav-login'), false);
    assert.equal(await eventsPage.nav.has('nav-admin'), false);

    await eventsPage.nav.goTo('nav-bookings');
    await new BookingsPage(browser()).waitUntilShown();
  });

  it('TC-UI-SHELL-03: a visitor who opens the bookings is sent to the login page', async () => {
    const bookingsPage = new BookingsPage(browser());

    await bookingsPage.visit();

    await new LoginPage(browser()).waitUntilShown();
    assert.equal(await bookingsPage.isShown(), false);
  });
});
