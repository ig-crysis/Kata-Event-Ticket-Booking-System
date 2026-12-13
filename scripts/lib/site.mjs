// A fresh copy of the whole app on this computer, for the browser tests and the screenshots.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createWriteStream, mkdirSync, rmSync } from 'node:fs';
import { connect } from 'node:net';
import { join, resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '..', '..');

/** A file for raw output, which is not committed. */
export const raw = (...path) => join(root, '.test-output', ...path);

// The throwaway PostgreSQL of docker-compose.yml ("db_test"). Nothing is read from a .env file, so a
// run can never reach another database. Values set here win over those in backend/.env.
const DATABASE_PORT = 5433;
export const databaseUrl = (name) =>
  `postgresql://tickets:tickets@localhost:${DATABASE_PORT}/${name}?schema=public`;

// Other ports than those for development, so both can run at the same time.
const API_PORT = 4100;
const WEBSITE_PORT = 5273;
const API_URL = `http://localhost:${API_PORT}/api`;
const WEBSITE_URL = `http://localhost:${WEBSITE_PORT}`;

// Made up for this run only.
const adminPassword = randomBytes(16).toString('hex');
const jwtSecret = randomBytes(32).toString('hex');
export const secrets = [adminPassword, jwtSecret];

const servers = [];
const stopServers = () => servers.forEach((server) => server.kill());
process.on('exit', stopServers);
process.on('SIGINT', () => process.exit(130));

/** Runs a command and fails when it does. */
export function run(folder, command, env = {}) {
  return new Promise((done, fail) => {
    const child = spawn(command, {
      cwd: join(root, folder),
      env: { ...process.env, ...env },
      shell: true, // npm is a script on Windows.
      stdio: 'inherit',
    });
    child.on('error', fail);
    child.on('exit', (code) =>
      code === 0 ? done() : fail(new Error(`"${command}" failed in ${folder}`)),
    );
  });
}

export function startEmpty(folder) {
  rmSync(raw(folder), { recursive: true, force: true });
  mkdirSync(raw(folder), { recursive: true });
}

const isInUse = (port) =>
  new Promise((answer) => {
    const socket = connect({ port, host: 'localhost' });
    socket.on('connect', () => {
      socket.destroy();
      answer(true);
    });
    socket.on('error', () => answer(false));
  });

export async function assertDatabaseRuns() {
  if (await isInUse(DATABASE_PORT)) return;
  throw new Error(
    'The test database is not running. Start it: docker compose up -d --wait db_test',
  );
}

/** Starts a server and waits until it answers. Its output goes to a file. */
async function startServer(name, { folder, args, env, port, url, log }) {
  if (await isInUse(port)) throw new Error(`Port ${port} is already in use`);
  const output = createWriteStream(log);
  const server = spawn(process.execPath, args, {
    cwd: join(root, folder),
    env: { ...process.env, ...env },
  });
  servers.push(server);
  server.stdout.pipe(output);
  server.stderr.pipe(output);

  for (let attempt = 0; attempt < 60 && server.exitCode === null; attempt++) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) return;
    await new Promise((resume) => setTimeout(resume, 500));
  }
  throw new Error(`The ${name} did not start, see ${log}`);
}

/**
 * Builds the app, starts it with a new database that has only the admin and the demo data, and stops it
 * after the work is done. The work gets the settings that the commands in e2e/ read.
 * @param {string} logFolder Where the output of the servers goes, inside ".test-output".
 * @param {(env: Record<string, string>) => Promise<void>} work
 */
export async function withSite(logFolder, work) {
  startEmpty(logFolder);
  await assertDatabaseRuns();
  const admin = { ADMIN_EMAIL: 'admin@example.com', ADMIN_PASSWORD: adminPassword };
  const api = {
    ...admin,
    ADMIN_NAME: 'Admin',
    NODE_ENV: 'development',
    PORT: String(API_PORT),
    DATABASE_URL: databaseUrl('tickets_e2e'),
    DIRECT_URL: databaseUrl('tickets_e2e'),
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: '1h',
    CORS_ORIGIN: WEBSITE_URL,
    AUTH_RATE_LIMIT: '1000', // The tests log in far more often than a person.
    TRUSTED_PROXIES: '0',
  };
  for (const script of ['build', 'db:create:e2e', 'db:deploy', 'db:seed', 'db:seed:demo']) {
    await run('backend', `npm run ${script}`, api);
  }
  const website = '--outDir ../.test-output/website --emptyOutDir';
  await run('frontend', `npm run build -- ${website}`, { VITE_API_URL: API_URL });

  try {
    await startServer('API', {
      folder: 'backend',
      args: ['dist/server.js'],
      env: api,
      port: API_PORT,
      url: `${API_URL}/health`,
      log: raw(logFolder, 'API.log'),
    });
    await startServer('website', {
      folder: 'frontend',
      args: [
        'node_modules/vite/bin/vite.js',
        ...['preview', '--port', String(WEBSITE_PORT), '--outDir', raw('website')],
      ],
      port: WEBSITE_PORT,
      url: WEBSITE_URL,
      log: raw(logFolder, 'website.log'),
    });
    await work({ ...admin, BASE_URL: WEBSITE_URL, API_URL });
  } finally {
    stopServers();
  }
}
