import assert from 'node:assert/strict';

import { BookingsPage } from '../pages/BookingsPage';
import { EventsPage } from '../pages/EventsPage';
import {
  bookTickets,
  cancelAllBookings,
  createEvent,
  createUser,
  deleteEvent,
  type TestEvent,
  type TestUser,
} from '../support/api';
import { startSession, useBrowser } from '../support/browser';
import { config } from '../support/config';
import { waitForVisible } from '../support/waits';

describe('Booking', () => {
  const browser = useBrowser();
  const events: TestEvent[] = [];
  const users: TestUser[] = [];

  /** These are removed again after the tests. */
  const addEvent = async (changes: Parameters<typeof createEvent>[0]) => {
    const event = await createEvent(changes);
    events.push(event);
    return event;
  };
  const addUser = async (name: string) => {
    const user = await createUser(name);
    users.push(user);
    return user;
  };

  before(function () {
    if (!config.admin.password) this.skip(); // Only an admin can create the events.
  });

  after(async () => {
    for (const user of users) await cancelAllBookings(user);
    for (const { id } of events) await deleteEvent(id);
  });

  const openEvents = async (user: TestUser) => {
    await startSession(browser(), user);
    return new EventsPage(browser()).open();
  };
  const openBookings = async (user: TestUser) => {
    await startSession(browser(), user);
    return new BookingsPage(browser()).open();
  };
  const toast = async () => (await waitForVisible(browser(), 'toast-success')).getText();

  it('TC-UI-BOOK-01: booking 2 tickets takes 2 seats and shows up in My Bookings', async () => {
    const event = await addEvent({ price: 499.5, seatsAvailable: 50 });
    const page = await openEvents(await addUser('Asha Rao'));

    const dialog = await page.startBooking(event.code);
    await dialog.addTicket();
    assert.equal(await dialog.tickets(), '2');
    assert.equal(await dialog.total(), '₹999');
    await dialog.confirm();
    await dialog.waitUntilClosed();

    assert.match(await toast(), /You booked 2 tickets for .* Total: ₹999/);
    await page.waitForTextOnCard(event.code, 'event-seats', '48 seats left');

    const bookings = await new BookingsPage(browser()).open();
    assert.equal(await bookings.textOfBooking('booking-event'), event.name);
    assert.equal(await bookings.textOfBooking('booking-venue'), event.venue);
    assert.equal(await bookings.textOfBooking('booking-ticket-count'), '2');
    assert.equal(await bookings.textOfBooking('booking-total-price'), '₹999');
    assert.equal(await bookings.textOfBooking('booking-status'), 'Confirmed');
  });

  it('TC-UI-BOOK-02: nobody can book more tickets than there are seats', async () => {
    const event = await addEvent({ seatsAvailable: 3 });
    const page = await openEvents(await addUser('Asha Rao'));

    const dialog = await page.startBooking(event.code);
    await dialog.addTicket();
    await dialog.addTicket();
    assert.equal(await dialog.tickets(), '3');
    assert.equal(await dialog.canAddTicket(), false);

    await dialog.typeTickets('4');
    await dialog.confirm();

    assert.equal(await dialog.ticketsError(), 'Only 3 seats are left');
    const bookings = await new BookingsPage(browser()).open();
    assert.match(await bookings.waitForNoBookings(), /No bookings yet/);
  });

  it('TC-UI-BOOK-03: a sold-out event cannot be booked', async () => {
    const event = await addEvent({ seatsAvailable: 0 });
    const page = await openEvents(await addUser('Asha Rao'));

    assert.equal(await page.canBook(event.code), false);
    assert.equal(await page.reasonNotToBook(event.code), 'This event is sold out');
  });

  it('TC-UI-BOOK-04: booking turns off when the event starts while the page is open', async () => {
    const user = await addUser('Asha Rao');
    const startsAt = new Date(Date.now() + 10_000).toISOString();
    const event = await addEvent({ startsAt });
    const page = await openEvents(user);
    assert.equal(await page.canBook(event.code), true);

    await page.waitUntilNotBookable(event.code);

    assert.ok(Date.now() >= Date.parse(startsAt));
    assert.equal(await page.textOnCard(event.code, 'event-state'), 'Started');
    assert.equal(await page.reasonNotToBook(event.code), 'This event has already started');
  });

  it('TC-UI-BOOK-05: cancelling gives the seats back', async () => {
    const event = await addEvent({ seatsAvailable: 50 });
    const user = await addUser('Asha Rao');
    await bookTickets(user, event.id, 2);
    const page = await openEvents(user);
    await page.waitForTextOnCard(event.code, 'event-seats', '48 seats left');

    const bookings = await new BookingsPage(browser()).open();
    await bookings.cancelBooking();

    assert.match(await toast(), /is cancelled/);
    await bookings.openTab('cancelled');
    assert.equal(await bookings.textOfBooking('booking-status'), 'Cancelled');
    await page.open();
    await page.waitForTextOnCard(event.code, 'event-seats', '50 seats left');
  });

  it('TC-UI-BOOK-06: a cancelled booking has no button to cancel', async () => {
    const event = await addEvent({});
    const user = await addUser('Asha Rao');
    await bookTickets(user, event.id, 1);
    const bookings = await openBookings(user);
    await bookings.textOfBooking('booking-status');
    assert.equal(await bookings.hasCancelButton(), true);

    await bookings.cancelBooking();
    await bookings.openTab('cancelled');

    assert.equal(await bookings.textOfBooking('booking-status'), 'Cancelled');
    assert.equal(await bookings.hasCancelButton(), false);
  });

  it('TC-UI-BOOK-07: a user does not see the bookings of another user', async () => {
    const event = await addEvent({});
    const [asha, ben] = [await addUser('Asha Rao'), await addUser('Ben Iyer')];
    await bookTickets(asha, event.id, 2);

    const ofAsha = await openBookings(asha);
    assert.equal(await ofAsha.textOfBooking('booking-event'), event.name);

    const ofBen = await openBookings(ben);
    assert.match(await ofBen.waitForNoBookings(), /No bookings yet/);
  });
});
