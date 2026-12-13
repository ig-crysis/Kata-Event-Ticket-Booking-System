import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

function readEnvFile(path: string): NodeJS.Dict<string> {
  return existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {};
}

const env = { ...readEnvFile(here('../.env')), ...process.env };

// The seeded admin is already described in backend/.env, so it need not be written down twice.
const backendEnv = readEnvFile(here('../../backend/.env'));

export const config = {
  baseUrl: env.BASE_URL || 'http://localhost:5173',
  apiUrl: env.API_URL || 'http://localhost:4000/api',
  headless: env.HEADLESS === 'true',
  admin: {
    email: env.ADMIN_EMAIL || backendEnv.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD || backendEnv.ADMIN_PASSWORD,
  },
  /** Selenium Manager keeps the chromedriver here instead of in the home folder. */
  driverCache: env.SE_CACHE_PATH || here('../.cache/selenium'),
};
