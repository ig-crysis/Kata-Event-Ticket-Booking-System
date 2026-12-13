import { By, error, until, type WebDriver, type WebElement } from 'selenium-webdriver';

const TIMEOUT_MS = 10_000;

/** The only kind of selector that the tests use. With more ids, each one is inside the one before. */
export const byTestId = (...testIds: string[]) =>
  By.css(testIds.map((testId) => `[data-testid="${testId}"]`).join(' '));

/** With more ids, each one is inside the one before, such as a button in a row. */
export async function waitForVisible(driver: WebDriver, ...testIds: string[]): Promise<WebElement> {
  const message = `"${testIds.join(' ')}" did not become visible`;
  return driver.wait(
    async () => {
      try {
        const [element] = await driver.findElements(byTestId(...testIds));
        return element && (await element.isDisplayed()) ? element : null;
      } catch (reason) {
        // React replaced the element between the two steps, so look again.
        if (reason instanceof error.StaleElementReferenceError) return null;
        throw reason;
      }
    },
    TIMEOUT_MS,
    message,
  ) as Promise<WebElement>;
}

/** Replaces what is in a field. */
export async function typeInto(driver: WebDriver, testId: string, text: string): Promise<void> {
  const field = await waitForVisible(driver, testId);
  await field.clear();
  await field.sendKeys(text);
}

/**
 * Sets a day such as "2030-01-31", or a day and time such as "2030-01-31T19:30". The keys for it differ
 * with the language of the computer.
 */
export async function setDate(driver: WebDriver, testId: string, value: string): Promise<void> {
  await driver.executeScript(
    `const [input, value] = arguments;
     Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
     input.dispatchEvent(new Event('input', { bubbles: true }));`,
    await waitForVisible(driver, testId),
    value,
  );
}

/** Waits until something that changes by itself has this text. */
export async function waitForText(
  read: () => Promise<string>,
  text: string,
  driver: WebDriver,
): Promise<void> {
  await driver.wait(
    async () => {
      try {
        return (await read()) === text;
      } catch (reason) {
        if (reason instanceof error.StaleElementReferenceError) return false;
        throw reason;
      }
    },
    TIMEOUT_MS,
    `The text did not become "${text}"`,
  );
}

export async function waitForGone(driver: WebDriver, testId: string): Promise<void> {
  await driver.wait(
    async () => (await driver.findElements(byTestId(testId))).length === 0,
    TIMEOUT_MS,
    `"${testId}" did not disappear`,
  );
}

/** Waits for an address such as "/login"; what follows the path, like a query, does not matter. */
export async function waitForPath(driver: WebDriver, path: string): Promise<void> {
  await driver.wait(
    async () => new URL(await driver.getCurrentUrl()).pathname === path,
    TIMEOUT_MS,
    `The address did not change to ${path}`,
  );
}

export async function waitForTitle(driver: WebDriver, title: string): Promise<void> {
  await driver.wait(until.titleIs(title), TIMEOUT_MS, `The title did not become "${title}"`);
}
