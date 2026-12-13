import { By, type WebElement } from 'selenium-webdriver';

import {
  byTestId,
  setDate,
  typeInto,
  waitForGone,
  waitForText,
  waitForVisible,
} from '../support/waits';
import { BasePage } from './BasePage';
import { BookingDialog } from './BookingDialog';

type TextFilter = 'search-input' | 'filter-venue' | 'filter-min-price' | 'filter-max-price';

export class EventsPage extends BasePage {
  protected readonly path = '/';
  protected readonly testId = 'events-page';

  async fill(filter: TextFilter, text: string): Promise<void> {
    await typeInto(this.driver, filter, text);
  }

  async filterValue(filter: TextFilter | 'filter-category'): Promise<string> {
    const field = await waitForVisible(this.driver, filter);
    return (await field.getAttribute('value')) ?? '';
  }

  async chooseCategory(category: string): Promise<void> {
    // Typing the first letters works the same in every language version of Chrome.
    await (await waitForVisible(this.driver, 'filter-category')).sendKeys(category);
  }

  /** Sets a day such as "2030-01-31". */
  async chooseDay(filter: 'filter-from' | 'filter-to', day: string): Promise<void> {
    await setDate(this.driver, filter, day);
  }

  /** On a phone most filters are behind a button. */
  async openFilters(): Promise<void> {
    await (await waitForVisible(this.driver, 'filters-button')).click();
  }

  /** Where a field starts and ends, in whole pixels from the left. */
  async filterEdges(testId: string): Promise<{ left: number; right: number }> {
    const { x, width } = await (await waitForVisible(this.driver, testId)).getRect();
    return { left: Math.round(x), right: Math.round(x + width) };
  }

  async click(button: 'clear-filters' | 'events-empty-clear'): Promise<void> {
    await (await waitForVisible(this.driver, button)).click();
  }

  async waitForEvent(code: string): Promise<void> {
    await waitForVisible(this.driver, `event-card-${code}`);
  }

  async waitForNoEvent(code: string): Promise<void> {
    await waitForGone(this.driver, `event-card-${code}`);
  }

  async waitForNoResults(): Promise<string> {
    return (await waitForVisible(this.driver, 'events-empty')).getText();
  }

  /** The text of one part of a card, such as "event-price". */
  async textOnCard(code: string, part: string): Promise<string> {
    const card = await waitForVisible(this.driver, `event-card-${code}`);
    return card.findElement(byTestId(part)).getText();
  }

  /** The exact start in UTC that belongs to the date on the card. */
  async startOnCard(code: string): Promise<string | null> {
    return (await waitForVisible(this.driver, `event-card-${code}`, 'event-date')).getAttribute(
      'datetime',
    );
  }

  async waitForTextOnCard(code: string, part: string, text: string): Promise<void> {
    await waitForText(() => this.textOnCard(code, part), text, this.driver);
  }

  async canBook(code: string): Promise<boolean> {
    return (await this.bookButton(code)).isEnabled();
  }

  /** Why the button is off, as its tooltip says. */
  async reasonNotToBook(code: string): Promise<string | null> {
    return (await this.bookButton(code)).getAttribute('title');
  }

  async waitUntilNotBookable(code: string): Promise<void> {
    await this.driver.wait(
      async () => !(await this.canBook(code)),
      20_000,
      `The button of ${code} did not turn off`,
    );
  }

  async startBooking(code: string): Promise<BookingDialog> {
    await (await this.bookButton(code)).click();
    return new BookingDialog(this.driver).waitUntilShown();
  }

  private async bookButton(code: string): Promise<WebElement> {
    const card = await waitForVisible(this.driver, `event-card-${code}`);
    return card.findElement(byTestId('book-button'));
  }

  /** Whether anything of the admin page is here, such as a button to edit. */
  async hasAdminControls(): Promise<boolean> {
    return (await this.driver.findElements(By.css('[data-testid^="admin-"]'))).length > 0;
  }

  async shownCodes(): Promise<string[]> {
    const codes = await this.driver.findElements(byTestId('event-code'));
    return Promise.all(codes.map((code) => code.getText()));
  }
}
