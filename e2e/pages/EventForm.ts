import type { WebDriver } from 'selenium-webdriver';

import { setDate, typeInto, waitForGone, waitForVisible } from '../support/waits';

/** What a person enters. The start is local, such as "2030-01-31T19:30". */
export interface EventFields {
  code: string;
  name: string;
  venue: string;
  category: 'Concert' | 'Conference' | 'Sports' | 'Theatre' | 'Other';
  'starts-at': string;
  price: string;
  seats: string;
  description: string;
}

/** The dialog on the admin page that creates or edits an event. */
export class EventForm {
  constructor(private readonly driver: WebDriver) {}

  async waitUntilShown(): Promise<this> {
    await waitForVisible(this.driver, 'event-form-dialog');
    return this;
  }

  async waitUntilClosed(): Promise<void> {
    await waitForGone(this.driver, 'event-form-dialog');
  }

  /** Replaces what is in these fields and leaves the others as they are. */
  async fill({ category, 'starts-at': startsAt, ...texts }: Partial<EventFields>): Promise<void> {
    for (const [field, text] of Object.entries(texts)) {
      await typeInto(this.driver, `event-form-${field}`, text);
    }
    if (category) {
      // Typing the first letters works the same in every language version of Chrome.
      await (await waitForVisible(this.driver, 'event-form-category')).sendKeys(category);
    }
    if (startsAt) await setDate(this.driver, 'event-form-starts-at', startsAt);
  }

  async valueOf(field: keyof EventFields): Promise<string | null> {
    return (await waitForVisible(this.driver, `event-form-${field}`)).getAttribute('value');
  }

  async submit(): Promise<void> {
    await (await waitForVisible(this.driver, 'event-form-submit')).click();
  }

  async errorAt(field: keyof EventFields): Promise<string> {
    return (await waitForVisible(this.driver, `event-form-${field}-error`)).getText();
  }
}
