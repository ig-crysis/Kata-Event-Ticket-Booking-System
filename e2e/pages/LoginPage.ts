import { typeInto, waitForVisible } from '../support/waits';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = '/login';
  protected readonly testId = 'login-page';

  async logIn(email: string, password: string): Promise<void> {
    await typeInto(this.driver, 'login-email', email);
    await typeInto(this.driver, 'login-password', password);
    await (await waitForVisible(this.driver, 'login-submit')).click();
  }

  async error(): Promise<string> {
    return (await waitForVisible(this.driver, 'login-error')).getText();
  }
}
