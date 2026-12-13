import assert from 'node:assert/strict';

import { AdminPage } from '../pages/AdminPage';
import { EventsPage } from '../pages/EventsPage';
import { LoginPage } from '../pages/LoginPage';
import {
  bookTickets,
  cancelAllBookings,
  createEvent,
  createUser,
  deleteEvent,
  listEvents,
  loginAdmin,
  newEvent,
  type Session,
  type TestUser,
} from '../support/api';
import { startSession, useBrowser } from '../support/browser';
import { config } from '../support/config';
import { inDays, localDay } from '../support/dates';

describe('Admin page', () => {
  const browser = useBrowser();
  // Every event of these tests, also those that the website creates. What is left is deleted again.
  const codes: string[] = [];
  // One user for all tests, because the live site limits logins and registrations.
  let user: TestUser | undefined;

  const prepareEvent = (changes?: Parameters<typeof newEvent>[0]) => {
    const event = newEvent(changes);
    codes.push(event.code);
    return event;
  };
  const addEvent = (changes?: Parameters<typeof newEvent>[0]) => createEvent(prepareEvent(changes));
  const getUser = async () => (user ??= await createUser('Asha Rao'));

  before(function () {
    if (!config.admin.password) this.skip(); // Only an admin can create the events.
  });

  after(async () => {
    if (user) await cancelAllBookings(user);
    if (codes.length === 0) return;
    for (const { id, code } of await listEvents()) {
      if (codes.includes(code)) await deleteEvent(id);
    }
  });

  const openAdmin = async () => {
    await startSession(browser(), await loginAdmin());
    return new AdminPage(browser()).open();
  };
  const openDashboard = async (session: Session) => {
    await startSession(browser(), session);
    return new EventsPage(browser()).open();
  };

  it('TC-UI-ADM-01: a new event is in the table and on the dashboard', async () => {
    const event = prepareEvent();
    const startsAt = `${localDay(inDays(30))}T19:45`;
    const page = await openAdmin();

    const form = await page.startCreating();
    await form.fill({
      code: event.code.toLowerCase(),
      name: event.name,
      venue: event.venue,
      category: 'Sports',
      'starts-at': startsAt,
      price: '750.50',
      seats: '120',
      description: 'Made by a browser test',
    });
    await form.submit();
    await form.waitUntilClosed();

    assert.equal(await page.toast('success'), `${event.name} was created`);
    const row = await page.textOfRow(event.code);
    assert.ok(row.includes(event.name) && row.includes(event.venue), row);
    assert.equal(await page.textInRow(event.code, 'admin-cell-category'), 'Sports');
    assert.equal(await page.textInRow(event.code, 'admin-cell-price'), '₹750.50');
    assert.equal(await page.textInRow(event.code, 'admin-cell-seats'), '120');

    const dashboard = await new EventsPage(browser()).open();
    assert.equal(await dashboard.textOnCard(event.code, 'event-name'), event.name);
    assert.equal(await dashboard.textOnCard(event.code, 'event-venue'), event.venue);
    assert.equal(await dashboard.textOnCard(event.code, 'event-category'), 'Sports');
    assert.equal(await dashboard.textOnCard(event.code, 'event-price'), '₹750.50');
    assert.equal(await dashboard.textOnCard(event.code, 'event-seats'), '120 seats left');
    assert.equal(await dashboard.startOnCard(event.code), new Date(startsAt).toISOString());
    // The language of the computer decides between the two ways to write the time.
    assert.match(await dashboard.textOnCard(event.code, 'event-date'), /\b(7:45\spm|19:45)\b/i);
  });

  it('TC-UI-ADM-02: a code can only be used once, in any case', async () => {
    const existing = await addEvent();
    const { name } = newEvent();
    const page = await openAdmin();

    const form = await page.startCreating();
    await form.fill({
      code: existing.code.toLowerCase(),
      name,
      venue: 'Other Hall',
      category: 'Concert',
      'starts-at': `${localDay(inDays(30))}T19:45`,
      price: '10',
      seats: '5',
    });
    await form.submit();

    assert.equal(await form.errorAt('code'), 'Another event already uses this code');
    const found = (await listEvents()).filter(
      (event) => event.code === existing.code || event.name === name,
    );
    assert.deepEqual(found, [existing]);
  });

  it('TC-UI-ADM-03: a new price and venue are in the table and on the dashboard', async () => {
    const event = await addEvent({ price: 100, venue: 'Old Hall' });
    const page = await openAdmin();

    const form = await page.startEditing(event.code);
    assert.equal(await form.valueOf('name'), event.name);
    assert.equal(await form.valueOf('venue'), 'Old Hall');
    await form.fill({ price: '250.50', venue: 'New Hall' });
    await form.submit();
    await form.waitUntilClosed();

    assert.equal(await page.toast('success'), `${event.name} was saved`);
    await page.waitForTextInRow(event.code, 'admin-cell-price', '₹250.50');
    assert.match(await page.textOfRow(event.code), /New Hall/);

    const dashboard = await new EventsPage(browser()).open();
    assert.equal(await dashboard.textOnCard(event.code, 'event-price'), '₹250.50');
    assert.equal(await dashboard.textOnCard(event.code, 'event-venue'), 'New Hall');
    assert.equal(await dashboard.textOnCard(event.code, 'event-seats'), '10 seats left');
    assert.equal(await dashboard.startOnCard(event.code), event.startsAt);
  });

  it('TC-UI-ADM-04: added seats are in the table and on the dashboard', async () => {
    const event = await addEvent({ seatsAvailable: 10 });
    const page = await openAdmin();
    assert.equal(await page.textInRow(event.code, 'admin-cell-seats'), '10');

    await page.addSeats(event.code, '25');

    assert.equal(await page.toast('success'), `${event.name} now has 35 seats`);
    await page.waitForTextInRow(event.code, 'admin-cell-seats', '35');
    const dashboard = await new EventsPage(browser()).open();
    assert.equal(await dashboard.textOnCard(event.code, 'event-seats'), '35 seats left');
  });

  it('TC-UI-ADM-05: a deleted event leaves the table and the dashboard', async () => {
    const event = await addEvent();
    const other = await addEvent();
    const page = await openAdmin();

    await page.deleteEvent(event.code);

    assert.equal(await page.toast('success'), `${event.name} was deleted`);
    await page.waitForNoRow(event.code);
    await page.waitForRow(other.code);
    const dashboard = await new EventsPage(browser()).open();
    await dashboard.waitForEvent(other.code); // Now the events are loaded.
    await dashboard.waitForNoEvent(event.code);
  });

  it('TC-UI-ADM-06: an event with a confirmed booking cannot be deleted', async () => {
    const event = await addEvent();
    await bookTickets(await getUser(), event.id, 1);
    const page = await openAdmin();

    await page.deleteEvent(event.code);

    assert.match(await page.deleteError(), /This event has confirmed bookings/);
    await page.keepEvent();
    await page.waitForRow(event.code);
    await page.open();
    await page.waitForRow(event.code);
  });

  it('TC-UI-ADM-07: only an admin can open the admin page', async () => {
    const adminPage = new AdminPage(browser());
    await adminPage.visit();
    await new LoginPage(browser()).waitUntilShown();

    await startSession(browser(), await getUser());
    await adminPage.visit();

    const dashboard = await new EventsPage(browser()).waitUntilShown();
    assert.match(await dashboard.toast('error'), /You are not allowed to open that page/);
    assert.equal(await adminPage.isShown(), false);
  });

  it('TC-UI-ADM-08: a user sees no admin link and no admin controls', async () => {
    const event = await addEvent();

    const dashboard = await openDashboard(await getUser());

    assert.equal(await dashboard.canBook(event.code), true);
    assert.equal(await dashboard.nav.has('nav-bookings'), true);
    assert.equal(await dashboard.nav.has('nav-admin'), false);
    assert.equal(await dashboard.hasAdminControls(), false);
  });

  it('TC-UI-ADM-09: the table can be searched and sorted by date', async () => {
    const later = await addEvent({ startsAt: inDays(9).toISOString() });
    const sooner = await addEvent({ startsAt: inDays(5).toISOString() });
    const page = await openAdmin();

    await page.waitForOrder([sooner.code, later.code]);
    await page.turnDateOrder();
    await page.waitForOrder([later.code, sooner.code]);
    await page.turnDateOrder();
    await page.waitForOrder([sooner.code, later.code]);

    await page.search(later.name.slice(5).toLowerCase());
    await page.waitForNoRow(sooner.code);
    await page.waitForRow(later.code);

    await page.search(sooner.code.toLowerCase());
    await page.waitForNoRow(later.code);
    await page.waitForRow(sooner.code);
  });
});
