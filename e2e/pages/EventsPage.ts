import { byTestId, typeInto, waitForGone, waitForVisible } from '../support/waits';
import { BasePage } from './BasePage';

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

  /** Sets a day such as "2030-01-31". The keys for it differ with the language of the computer. */
  async chooseDay(filter: 'filter-from' | 'filter-to', day: string): Promise<void> {
    await this.driver.executeScript(
      `const [input, day] = arguments;
       Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, day);
       input.dispatchEvent(new Event('input', { bubbles: true }));`,
      await waitForVisible(this.driver, filter),
      day,
    );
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

  async shownCodes(): Promise<string[]> {
    const codes = await this.driver.findElements(byTestId('event-code'));
    return Promise.all(codes.map((code) => code.getText()));
  }
}
