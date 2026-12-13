import { byTestId, waitForGone, waitForVisible } from '../support/waits';
import { BasePage } from './BasePage';

export class BookingsPage extends BasePage {
  protected readonly path = '/bookings';
  protected readonly testId = 'bookings-page';

  async openTab(tab: 'upcoming' | 'past' | 'cancelled'): Promise<void> {
    await (await waitForVisible(this.driver, `bookings-tab-${tab}`)).click();
  }

  /** The text of one part of the only booking in this tab, such as "booking-status". */
  async textOfBooking(part: string): Promise<string> {
    return (await waitForVisible(this.driver, part)).getText();
  }

  async waitForNoBookings(): Promise<string> {
    return (await waitForVisible(this.driver, 'bookings-empty')).getText();
  }

  async hasCancelButton(): Promise<boolean> {
    return (await this.driver.findElements(byTestId('cancel-button'))).length > 0;
  }

  async cancelBooking(): Promise<void> {
    await (await waitForVisible(this.driver, 'cancel-button')).click();
    await (await waitForVisible(this.driver, 'cancel-confirm')).click();
    await waitForGone(this.driver, 'cancel-dialog');
  }
}
