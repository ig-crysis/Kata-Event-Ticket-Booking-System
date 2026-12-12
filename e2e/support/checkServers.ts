import { config } from './config';

async function check(name: string, url: string): Promise<void> {
  const response = await fetch(url).catch(() => null);
  if (!response?.ok) {
    throw new Error(`The ${name} does not answer at ${url}. Start it before running the tests.`);
  }
}

/** Runs once before all tests, so that a server that is not running gives one clear message. */
export async function mochaGlobalSetup(): Promise<void> {
  await check('website', config.baseUrl);
  await check('API', `${config.apiUrl}/health`);
}
