import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { AdminPage } from '../pages/AdminPage';
import { BookingsPage } from '../pages/BookingsPage';
import { EventsPage } from '../pages/EventsPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { bookTickets, listEvents, loginAdmin, logIn, request, type Session } from '../support/api';
import { startSession, useBrowser } from '../support/browser';
import { config } from '../support/config';
import { setScreen } from '../support/layout';
import { waitForVisible } from '../support/waits';

// The live site only gets the pages that everybody can open with the public demo account.
const folder = fileURLToPath(
  new URL(`../../docs/screenshots/${config.isLocalApi ? 'local' : 'live'}/`, import.meta.url),
);

/** The public account of "npm run db:seed:demo", see backend/prisma/demoUser.ts. */
const DEMO_USER = { email: 'demo@example.com', password: 'demo-password' };

describe(`Screenshots of ${config.baseUrl}`, () => {
  const browser = useBrowser();
  let demo: Session;

  /** Saves what is on the screen. The pictures are public, so nothing on them may be personal. */
  const save = async (name: string) => {
    const shown = await browser().executeAsyncScript<string>(
      `const done = arguments[arguments.length - 1];
       const fields = [...document.querySelectorAll('input')].map(({ value }) => value);
       const changes = document.getAnimations()
         .filter((animation) => animation.effect.getComputedTiming().endTime !== Infinity)
         .map((animation) => animation.finished);
       Promise.allSettled([document.fonts.ready, ...changes])
         .then(() => done([document.body.innerText, ...fields].join(' ')));`,
    );
    assert.doesNotMatch(shown, /@/, `${name} shows an email address`);
    writeFileSync(`${folder}${name}.png`, await browser().takeScreenshot(), 'base64');
  };

  before(async () => {
    mkdirSync(folder, { recursive: true });
    demo = await logIn(DEMO_USER);
    if (!config.isLocalApi) return;

    // A new database has no bookings. The live site stays as it is.
    const events = await listEvents();
    const book = async (code: string, tickets: number) => {
      const event = events.find((candidate) => candidate.code === code);
      assert.ok(event, `${code} is missing. Run "npm run db:seed:demo" in backend/.`);
      return bookTickets(demo, event.id, tickets);
    };
    await book('DEMO-JAZZ', 2);
    await book('DEMO-TSCONF', 1);
    const { id } = await book('DEMO-HAMLET', 2);
    await request('POST', `/bookings/${id}/cancel`, undefined, demo.token);
  });

  beforeEach(() => setScreen(browser(), 'computer', 2));

  it('login', async () => {
    await new LoginPage(browser()).open();
    await save('login');
  });

  it('register', async () => {
    await new RegisterPage(browser()).open();
    await save('register');
  });

  it('dashboard', async () => {
    await startSession(browser(), demo);
    await new EventsPage(browser()).open();
    await waitForVisible(browser(), 'events-list');
    await save('dashboard');
  });

  it('filters', async () => {
    await startSession(browser(), demo);
    const page = await new EventsPage(browser()).open();
    await page.waitForEvent('DEMO-TSCONF');
    await page.chooseCategory('Concert');
    await page.fill('filter-max-price', '1000');
    await page.waitForNoEvent('DEMO-TSCONF');
    await page.waitForNoEvent('DEMO-ROCK');
    await save('filters');
  });

  it('booking dialog', async () => {
    await startSession(browser(), demo);
    const page = await new EventsPage(browser()).open();
    const dialog = await page.startBooking('DEMO-TDD');
    await dialog.addTicket();
    await save('booking-dialog');
  });

  it('my bookings', async () => {
    await startSession(browser(), demo);
    await new BookingsPage(browser()).open();
    await waitForVisible(browser(), 'bookings-tab-upcoming');
    await save('my-bookings');
  });

  it('phone', async () => {
    await setScreen(browser(), 'phone', 2);
    await startSession(browser(), demo);
    await new EventsPage(browser()).open();
    await waitForVisible(browser(), 'events-list');
    await save('phone');
  });

  it('admin table and form', async function () {
    if (!config.isLocalApi) this.skip();
    await startSession(browser(), await loginAdmin());
    const page = await new AdminPage(browser()).open();
    await page.waitForRow('DEMO-JAZZ');
    await save('admin-table');

    await page.startEditing('DEMO-JAZZ');
    await save('admin-form');
  });
});
