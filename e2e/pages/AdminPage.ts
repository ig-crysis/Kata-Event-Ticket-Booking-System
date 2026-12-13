import { byTestId, typeInto, waitForGone, waitForText, waitForVisible } from '../support/waits';
import { BasePage } from './BasePage';
import { EventForm } from './EventForm';

type RowButton = 'admin-edit' | 'admin-add-seats' | 'admin-delete';

export class AdminPage extends BasePage {
  protected readonly path = '/admin';
  protected readonly testId = 'admin-page';

  async waitForRow(code: string): Promise<void> {
    await waitForVisible(this.driver, `admin-row-${code}`);
  }

  async waitForNoRow(code: string): Promise<void> {
    await waitForGone(this.driver, `admin-row-${code}`);
  }

  async textOfRow(code: string): Promise<string> {
    return (await waitForVisible(this.driver, `admin-row-${code}`)).getText();
  }

  /** The text of one cell, such as "admin-cell-price". */
  async textInRow(code: string, cell: string): Promise<string> {
    return (await waitForVisible(this.driver, `admin-row-${code}`, cell)).getText();
  }

  async waitForTextInRow(code: string, cell: string, text: string): Promise<void> {
    await waitForText(() => this.textInRow(code, cell), text, this.driver);
  }

  async startCreating(): Promise<EventForm> {
    await (await waitForVisible(this.driver, 'admin-create')).click();
    return new EventForm(this.driver).waitUntilShown();
  }

  async startEditing(code: string): Promise<EventForm> {
    await this.clickInRow(code, 'admin-edit');
    return new EventForm(this.driver).waitUntilShown();
  }

  async addSeats(code: string, seats: string): Promise<void> {
    await this.clickInRow(code, 'admin-add-seats');
    await typeInto(this.driver, 'add-seats-input', seats);
    await (await waitForVisible(this.driver, 'add-seats-submit')).click();
    await waitForGone(this.driver, 'add-seats-dialog');
  }

  /** Confirms the question too. The dialog stays open when the API refuses. */
  async deleteEvent(code: string): Promise<void> {
    await this.clickInRow(code, 'admin-delete');
    await (await waitForVisible(this.driver, 'delete-confirm')).click();
  }

  async deleteError(): Promise<string> {
    return (await waitForVisible(this.driver, 'delete-error')).getText();
  }

  async keepEvent(): Promise<void> {
    await (await waitForVisible(this.driver, 'delete-keep')).click();
    await waitForGone(this.driver, 'delete-dialog');
  }

  async search(text: string): Promise<void> {
    await typeInto(this.driver, 'admin-search', text);
  }

  async turnDateOrder(): Promise<void> {
    await (await waitForVisible(this.driver, 'admin-sort-date')).click();
  }

  /** Waits until these events are in this order. Others in the table do not matter. */
  async waitForOrder(codes: string[]): Promise<void> {
    const order = async () => {
      const shown = await this.shownCodes();
      return shown.filter((code) => codes.includes(code)).join(', ');
    };
    await waitForText(order, codes.join(', '), this.driver);
  }

  private async shownCodes(): Promise<string[]> {
    const codes = await this.driver.findElements(byTestId('admin-table', 'admin-cell-code'));
    return Promise.all(codes.map((code) => code.getText()));
  }

  private async clickInRow(code: string, button: RowButton): Promise<void> {
    await (await waitForVisible(this.driver, `admin-row-${code}`, button)).click();
  }
}
