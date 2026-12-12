import { Browser, Builder } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

import { config } from './config';

/** Starts Chrome. Selenium Manager downloads the matching chromedriver on the first run. */
export async function createDriver(): Promise<chrome.Driver> {
  process.env.SE_CACHE_PATH = config.driverCache;

  const options = new chrome.Options();
  options.addArguments('--window-size=1280,900', '--lang=en-US');
  if (config.headless) options.addArguments('--headless=new');

  return (await new Builder()
    .forBrowser(Browser.CHROME)
    .setChromeOptions(options)
    .build()) as chrome.Driver;
}
