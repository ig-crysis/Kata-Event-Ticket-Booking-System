import type { WebDriver } from 'selenium-webdriver';
import type { Driver } from 'selenium-webdriver/chrome.js';

/** The widths that the website is checked at: a phone, a tablet and a computer. */
export const SCREENS = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  computer: { width: 1280, height: 800 },
};

export type Screen = keyof typeof SCREENS;

/** Changes the size of the page itself, because a window cannot be as narrow as a phone. */
export async function setScreen(
  driver: WebDriver,
  screen: Screen,
  deviceScaleFactor = 1,
): Promise<void> {
  await (driver as Driver).sendDevToolsCommand('Emulation.setDeviceMetricsOverride', {
    ...SCREENS[screen],
    deviceScaleFactor,
    mobile: screen === 'phone',
  });
}

/** How many pixels the page is wider than the screen. */
export async function sidewaysScroll(driver: WebDriver): Promise<number> {
  return driver.executeScript<number>(
    `const page = document.documentElement;
     return page.scrollWidth - page.clientWidth;`,
  );
}

/** How bright a color such as "rgb(28, 63, 183)" looks, from 0 to 1, as WCAG defines it. */
function luminance(color: string): number {
  const channels = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const share = channel / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** From 1 (the same color) to 21 (black on white). */
export function contrast(one: string, other: string): number {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}
