import type { WebDriver } from 'selenium-webdriver';

import { config } from '../support/config';
import { byTestId, waitForPath, waitForVisible } from '../support/waits';
import { NavBar } from './NavBar';

/** What every page has: an address, an element that shows that it is there, and the navigation. */
export abstract class BasePage {
  protected abstract readonly path: string;
  protected abstract readonly testId: string;
  readonly nav: NavBar;

  constructor(protected readonly driver: WebDriver) {
    this.nav = new NavBar(driver);
  }

  /** Goes to the address of the page, without expecting that this page is shown. */
  async visit(): Promise<void> {
    await this.driver.get(config.baseUrl + this.path);
  }

  async open(): Promise<this> {
    await this.visit();
    return this.waitUntilShown();
  }

  async waitUntilShown(): Promise<this> {
    await waitForPath(this.driver, this.path);
    await waitForVisible(this.driver, this.testId);
    return this;
  }

  /** The text of the message that pops up after an action. */
  async toast(tone: 'success' | 'error'): Promise<string> {
    return (await waitForVisible(this.driver, `toast-${tone}`)).getText();
  }

  async isShown(): Promise<boolean> {
    return (await this.driver.findElements(byTestId(this.testId))).length > 0;
  }
}
