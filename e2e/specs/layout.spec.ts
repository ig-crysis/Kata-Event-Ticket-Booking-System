import assert from 'node:assert/strict';

import { AdminPage } from '../pages/AdminPage';
import { BookingsPage } from '../pages/BookingsPage';
import { EventsPage } from '../pages/EventsPage';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { createUser, loginAdmin } from '../support/api';
import { startSession, useBrowser } from '../support/browser';
import { config } from '../support/config';
import { contrast, type Screen, SCREENS, setScreen, sidewaysScroll } from '../support/layout';
import { waitForVisible } from '../support/waits';

describe('Layout and accessibility', () => {
  const browser = useBrowser();

  it('TC-UI-LAYOUT-01: no page scrolls sideways on a phone, tablet or computer', async function () {
    if (!config.admin.password) this.skip();
    const admin = await loginAdmin();
    const visitorPages = [new LoginPage(browser()), new RegisterPage(browser())];
    const adminPages = [
      new EventsPage(browser()),
      new BookingsPage(browser()),
      new AdminPage(browser()),
    ];

    for (const screen of Object.keys(SCREENS) as Screen[]) {
      await setScreen(browser(), screen);
      for (const page of visitorPages) {
        await page.open();
        assert.equal(await sidewaysScroll(browser()), 0, `${page.constructor.name}, ${screen}`);
      }
      await startSession(browser(), admin);
      for (const page of adminPages) {
        await page.open();
        assert.equal(await sidewaysScroll(browser()), 0, `${page.constructor.name}, ${screen}`);
      }
      await adminPages[0]?.nav.logOut(screen === 'phone');
    }
  });

  it('TC-UI-LAYOUT-02: the filters on a phone stay inside their columns', async () => {
    await setScreen(browser(), 'phone');
    await startSession(browser(), await createUser());
    const page = await new EventsPage(browser()).open();
    await page.openFilters();

    const category = await page.filterEdges('filter-category');
    const venue = await page.filterEdges('filter-venue');

    assert.deepEqual(await page.filterEdges('filter-from'), category);
    assert.deepEqual(await page.filterEdges('filter-to'), venue);
  });

  it('TC-UI-LAYOUT-03: the line below the chosen tab has enough contrast', async () => {
    await startSession(browser(), await createUser());
    await new BookingsPage(browser()).open();

    const tab = await waitForVisible(browser(), 'bookings-tab-upcoming');
    const line = await tab.getCssValue('border-bottom-color');
    const background = await browser().executeScript<string>(
      'return getComputedStyle(document.body).backgroundColor',
    );

    assert.ok(contrast(line, background) >= 3, `${line} on ${background}`);
  });

  it('TC-UI-LAYOUT-04: the focus ring of the button in a message is not cut off', async () => {
    await startSession(browser(), await createUser());
    await new AdminPage(browser()).visit(); // Gives a user a message.

    const button = await waitForVisible(browser(), 'toast-error', 'toast-dismiss');
    await browser().executeScript('arguments[0].focus()', button);

    const ring = parseFloat(await button.getCssValue('outline-width'));
    const gap = parseFloat(await button.getCssValue('outline-offset'));
    assert.ok(ring >= 2, `The ring is ${ring} pixels wide`);
    assert.ok(ring + gap <= 0, `The ring sticks out by ${ring + gap} pixels`);
  });
});
