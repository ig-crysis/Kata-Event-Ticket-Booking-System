import { typeInto, waitForVisible } from '../support/waits';
import { BasePage } from './BasePage';

export interface RegistrationForm {
  name: string;
  email: string;
  password: string;
  'confirm-password': string;
}

export class RegisterPage extends BasePage {
  protected readonly path = '/register';
  protected readonly testId = 'register-page';

  async register(form: RegistrationForm): Promise<void> {
    for (const [field, value] of Object.entries(form)) {
      await typeInto(this.driver, `register-${field}`, value);
    }
    await (await waitForVisible(this.driver, 'register-submit')).click();
  }

  async errorAt(field: keyof RegistrationForm): Promise<string> {
    return (await waitForVisible(this.driver, `register-${field}-error`)).getText();
  }
}
