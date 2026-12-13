import assert from 'node:assert/strict';

import { BookingsPage } from '../pages/BookingsPage';
import { EventsPage } from '../pages/EventsPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { createUser, loginAdmin, newAccount, type TestUser } from '../support/api';
import { startSession, useBrowser } from '../support/browser';
import { config } from '../support/config';

describe('Registration and login', () => {
  const browser = useBrowser();
  // One user for all tests, because the live site limits logins and registrations.
  let user: TestUser;

  before(async () => {
    user = await createUser('Asha Rao');
  });

  it('TC-UI-AUTH-01: a visitor creates an account and is logged in', async () => {
    const account = newAccount('Ravi Iyer');
    const registerPage = await new RegisterPage(browser()).open();

    await registerPage.register({ ...account, 'confirm-password': account.password });

    const eventsPage = await new EventsPage(browser()).waitUntilShown();
    assert.equal(await eventsPage.nav.userName(), 'Ravi Iyer');
  });

  it('TC-UI-AUTH-02: an email address can only be registered once, in any case', async () => {
    const account = { ...newAccount(), email: user.user.email.toUpperCase() };
    const registerPage = await new RegisterPage(browser()).open();

    await registerPage.register({ ...account, 'confirm-password': account.password });

    assert.equal(await registerPage.errorAt('email'), 'This email is already registered');
    assert.equal(await registerPage.isShown(), true);
  });

  it('TC-UI-AUTH-03: the registration explains every mistake', async () => {
    const registerPage = await new RegisterPage(browser()).open();

    await registerPage.register({
      name: ' ',
      email: 'asha@example',
      password: 'short',
      'confirm-password': 'other',
    });

    assert.equal(await registerPage.errorAt('name'), 'Name is required');
    assert.equal(await registerPage.errorAt('email'), 'Email is not valid');
    assert.equal(
      await registerPage.errorAt('password'),
      'Password must have at least 8 characters',
    );
    assert.equal(await registerPage.errorAt('confirm-password'), 'The passwords do not match');
  });

  it('TC-UI-AUTH-04: a user logs in', async () => {
    const loginPage = await new LoginPage(browser()).open();

    await loginPage.logIn(user.user.email, user.password);

    const eventsPage = await new EventsPage(browser()).waitUntilShown();
    assert.equal(await eventsPage.nav.userName(), 'Asha Rao');
  });

  it('TC-UI-AUTH-05: a wrong password is refused', async () => {
    const loginPage = await new LoginPage(browser()).open();

    await loginPage.logIn(user.user.email, 'wrong password');

    assert.equal(await loginPage.error(), 'Invalid email or password');
    assert.equal(await loginPage.nav.has('nav-login'), true);
  });

  it('TC-UI-AUTH-06: a logout ends the session, also after a reload', async () => {
    await startSession(browser(), user);
    const eventsPage = await new EventsPage(browser()).open();

    await eventsPage.nav.logOut();

    const loginPage = await new LoginPage(browser()).waitUntilShown();
    assert.equal(await loginPage.nav.has('nav-events'), false);
    await eventsPage.visit();
    await loginPage.waitUntilShown();
  });

  it('TC-UI-AUTH-07: the login returns to the page that the visitor wanted', async () => {
    const bookingsPage = new BookingsPage(browser());
    await bookingsPage.visit();
    const loginPage = await new LoginPage(browser()).waitUntilShown();

    await loginPage.logIn(user.user.email, user.password);

    await bookingsPage.waitUntilShown();
  });

  it('TC-UI-AUTH-08: a user does not see the admin link', async () => {
    await startSession(browser(), user);
    const eventsPage = await new EventsPage(browser()).open();

    assert.equal(await eventsPage.nav.has('nav-bookings'), true);
    assert.equal(await eventsPage.nav.has('nav-admin'), false);
  });

  it('TC-UI-AUTH-09: an admin sees the admin link', async function () {
    if (!config.admin.password) this.skip();
    await startSession(browser(), await loginAdmin());

    const eventsPage = await new EventsPage(browser()).open();

    assert.equal(await eventsPage.nav.has('nav-admin'), true);
  });
});
