import type { WebDriver } from 'selenium-webdriver';

import { typeInto, waitForGone, waitForVisible } from '../support/waits';

/** The dialog on the events page that books tickets. */
export class BookingDialog {
  constructor(private readonly driver: WebDriver) {}

  async waitUntilShown(): Promise<this> {
    await waitForVisible(this.driver, 'booking-dialog');
    return this;
  }

  async waitUntilClosed(): Promise<void> {
    await waitForGone(this.driver, 'booking-dialog');
  }

  async addTicket(): Promise<void> {
    await (await waitForVisible(this.driver, 'booking-more')).click();
  }

  async canAddTicket(): Promise<boolean> {
    return (await waitForVisible(this.driver, 'booking-more')).isEnabled();
  }

  async typeTickets(tickets: string): Promise<void> {
    await typeInto(this.driver, 'booking-tickets', tickets);
  }

  async tickets(): Promise<string | null> {
    return (await waitForVisible(this.driver, 'booking-tickets')).getAttribute('value');
  }

  async total(): Promise<string> {
    return (await waitForVisible(this.driver, 'booking-total')).getText();
  }

  async confirm(): Promise<void> {
    await (await waitForVisible(this.driver, 'booking-confirm')).click();
  }

  async ticketsError(): Promise<string> {
    return (await waitForVisible(this.driver, 'booking-tickets-error')).getText();
  }
}
