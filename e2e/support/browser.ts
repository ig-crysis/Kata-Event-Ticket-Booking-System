import addContext from 'mochawesome/addContext.js';
import type { WebDriver } from 'selenium-webdriver';
import type { Driver } from 'selenium-webdriver/chrome.js';

import type { Session } from './api';
import { config } from './config';
import { createDriver } from './driver';

/**
 * Gives a describe block its own browser. Every test starts logged out, and a failed test leaves a
 * screenshot and the address in the report.
 */
export function useBrowser(): () => WebDriver {
  let driver: Driver | undefined;

  before(async () => {
    driver = await createDriver();
  });

  afterEach(async function () {
    if (!driver) return;
    if (this.currentTest?.state === 'failed') {
      const screenshot = await driver.takeScreenshot();
      addContext(this, { title: 'Address', value: await driver.getCurrentUrl() });
      addContext(this, { title: 'Screenshot', value: `data:image/png;base64,${screenshot}` });
    }
    // Unlike localStorage.clear(), this also works when the test never opened the website.
    await driver.sendDevToolsCommand('Storage.clearDataForOrigin', {
      origin: new URL(config.baseUrl).origin,
      storageTypes: 'all',
    });
  });

  after(async () => {
    await driver?.quit();
  });

  return () => {
    if (!driver) throw new Error('The browser only exists while a test is running');
    return driver;
  };
}

/** Logs in without the login page, for tests that are about something else. */
export async function startSession(driver: WebDriver, { token, user }: Session): Promise<void> {
  await driver.get(`${config.baseUrl}/login`);
  await driver.executeScript(
    'window.localStorage.setItem("tearline.session", arguments[0])',
    JSON.stringify({ token, user }),
  );
}
