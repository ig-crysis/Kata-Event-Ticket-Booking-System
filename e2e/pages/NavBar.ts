import type { WebDriver } from 'selenium-webdriver';

import { byTestId, waitForVisible } from '../support/waits';

export type NavItem =
  'nav-logo' | 'nav-events' | 'nav-bookings' | 'nav-admin' | 'nav-login' | 'nav-register';

export class NavBar {
  constructor(private readonly driver: WebDriver) {}

  async waitUntilShown(): Promise<void> {
    await waitForVisible(this.driver, 'main-nav');
  }

  /** Whether the item is visible right now. Wait for the page first. */
  async has(item: NavItem): Promise<boolean> {
    const [element] = await this.driver.findElements(byTestId(item));
    return element !== undefined && element.isDisplayed();
  }

  async goTo(item: NavItem): Promise<void> {
    await (await waitForVisible(this.driver, item)).click();
  }

  /** On a phone the user menu is inside the main menu. */
  async logOut(isPhone = false): Promise<void> {
    if (isPhone) await (await waitForVisible(this.driver, 'mobile-menu-button')).click();
    await (await waitForVisible(this.driver, 'user-menu-button')).click();
    await (await waitForVisible(this.driver, 'logout-button')).click();
  }

  async userName(): Promise<string> {
    return (await waitForVisible(this.driver, 'user-menu-button')).getText();
  }
}
