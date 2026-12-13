import assert from 'node:assert/strict';

import { EventsPage } from '../pages/EventsPage';
import {
  createEvent,
  createUser,
  deleteEvent,
  type TestEvent,
  type TestUser,
} from '../support/api';
import { startSession, useBrowser } from '../support/browser';
import { config } from '../support/config';

const DAY_MS = 24 * 60 * 60 * 1000;

const inDays = (days: number) => new Date(Date.now() + days * DAY_MS);

/** The day such as "2030-01-31" in the time zone of this computer, which the browser uses too. */
function localDay(date: Date): string {
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

describe('Events dashboard', () => {
  const browser = useBrowser();
  const created: TestEvent[] = [];
  let user: TestUser;
  let concert: TestEvent;
  let match: TestEvent;
  let play: TestEvent;
  let page: EventsPage;

  /** Creates an event that is deleted again after the tests. */
  const addEvent = async (...args: Parameters<typeof createEvent>) => {
    const event = await createEvent(...args);
    created.push(event);
    return event;
  };

  before(async function () {
    if (!config.admin.password) this.skip(); // Only an admin can create the events.

    user = await createUser('Asha Rao');
    const venue = `Hall ${user.user.id.slice(0, 8)}`;
    concert = await addEvent({
      category: 'CONCERT',
      venue,
      price: 100,
      startsAt: inDays(10).toISOString(),
    });
    match = await addEvent({
      category: 'SPORTS',
      venue,
      price: 500.5,
      startsAt: inDays(20).toISOString(),
    });
    play = await addEvent({
      category: 'THEATRE',
      venue,
      price: 900,
      startsAt: inDays(30).toISOString(),
      seatsAvailable: 0,
    });
  });

  after(async () => {
    for (const { id } of created) await deleteEvent(id);
  });

  beforeEach(async () => {
    await startSession(browser(), user);
    page = await new EventsPage(browser()).open();
  });

  /** Waits until this is the only one of the three events. Others in the database do not matter. */
  const waitForOnly = async (expected: TestEvent) => {
    for (const event of [concert, match, play]) {
      if (event !== expected) await page.waitForNoEvent(event.code);
    }
    await page.waitForEvent(expected.code);
  };

  const waitForAll = async () => {
    for (const { code } of [concert, match, play]) await page.waitForEvent(code);
  };

  it('TC-UI-EVT-01: the upcoming events are shown as cards', async () => {
    await waitForAll();

    assert.equal(await page.textOnCard(match.code, 'event-name'), match.name);
    assert.equal(await page.textOnCard(match.code, 'event-code'), match.code);
    assert.equal(await page.textOnCard(match.code, 'event-venue'), match.venue);
    assert.equal(await page.textOnCard(match.code, 'event-category'), 'Sports');
    assert.equal(await page.textOnCard(match.code, 'event-price'), '₹500.50');
    assert.equal(await page.textOnCard(match.code, 'event-seats'), '10 seats left');
    assert.equal(await page.textOnCard(match.code, 'event-state'), 'Few seats left');
    assert.equal(await page.textOnCard(play.code, 'event-state'), 'Sold out');
  });

  it('TC-UI-EVT-02: the search finds an event by a part of its name', async () => {
    await page.fill('search-input', match.name.slice(5).toLowerCase());

    await waitForOnly(match);
  });

  it('TC-UI-EVT-03: the events of one category', async () => {
    await page.chooseCategory('Sports');

    await waitForOnly(match);
  });

  it('TC-UI-EVT-04: the events within a price range', async () => {
    await page.fill('filter-min-price', '500');
    await page.fill('filter-max-price', '500.5');

    await waitForOnly(match);
  });

  it('TC-UI-EVT-05: the events of one day', async () => {
    const day = localDay(new Date(match.startsAt));
    await page.chooseDay('filter-from', day);
    await page.chooseDay('filter-to', day);

    await waitForOnly(match);
  });

  it('TC-UI-EVT-06: all filters together', async () => {
    await page.fill('search-input', 'test event');
    await page.fill('filter-venue', concert.venue);
    await page.chooseCategory('Concert');
    await page.fill('filter-max-price', '100');
    await page.chooseDay('filter-to', localDay(inDays(11)));

    await waitForOnly(concert);
    assert.deepEqual(await page.shownCodes(), [concert.code]);
  });

  it('TC-UI-EVT-07: a search without results can be cleared', async () => {
    await page.fill('search-input', `nothing ${match.code}`);
    assert.match(await page.waitForNoResults(), /No events match your filters/);

    await page.click('events-empty-clear');

    await waitForAll();
  });

  it('TC-UI-EVT-08: all filters can be cleared at once', async () => {
    await page.fill('filter-venue', match.venue);
    await page.chooseCategory('Sports');
    await waitForOnly(match);

    await page.click('clear-filters');

    await waitForAll();
    assert.equal(await page.filterValue('filter-venue'), '');
    assert.equal(await page.filterValue('filter-category'), '');
    assert.equal(new URL(await browser().getCurrentUrl()).search, '');
  });

  it('TC-UI-EVT-09: the filters are still there after a reload', async () => {
    await page.fill('filter-venue', match.venue);
    await page.chooseCategory('Sports');
    await waitForOnly(match);

    await browser().navigate().refresh();

    await waitForOnly(match);
    assert.equal(await page.filterValue('filter-venue'), match.venue);
    assert.equal(await page.filterValue('filter-category'), 'SPORTS');
    assert.deepEqual(await page.shownCodes(), [match.code]);
  });
});
