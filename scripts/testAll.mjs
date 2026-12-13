// Runs the backend, frontend and browser tests and renews their reports in docs/test-reports.
// Usage: node scripts/testAll.mjs [backend|frontend|e2e ...]   (without a name: all of them)
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createWriteStream, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { userInfo } from 'node:os';
import { join, resolve } from 'node:path';

import { findPrivateText, removeProjectPath, renderVitestReport } from './lib/reports.mjs';
import { readCoverage, readMochaTotals, readTotals, renderSummary } from './lib/results.mjs';
import { runSuites } from './lib/suites.mjs';

const root = resolve(import.meta.dirname, '..');
const raw = (...path) => join(root, '.test-output', ...path); // Not committed.
const published = (...path) => join(root, 'docs', 'test-reports', ...path);

// The throwaway PostgreSQL of docker-compose.yml ("db_test"). Nothing is read from a .env file, so a
// run can never reach another database. Values set here win over those in backend/.env.
const DATABASE_PORT = 5433;
const databaseUrl = (name) =>
  `postgresql://tickets:tickets@localhost:${DATABASE_PORT}/${name}?schema=public`;

// Other ports than those for development, so both can run at the same time.
const API_PORT = 4100;
const WEBSITE_PORT = 5273;
const API_URL = `http://localhost:${API_PORT}/api`;
const WEBSITE_URL = `http://localhost:${WEBSITE_PORT}`;

// Made up for this run only.
const adminPassword = randomBytes(16).toString('hex');
const jwtSecret = randomBytes(32).toString('hex');

const privateText = {
  // In CI the name is a common word, such as "runner".
  userName: process.env.CI ? undefined : userInfo().username,
  secrets: [adminPassword, jwtSecret],
};

const servers = [];
process.on('exit', () => servers.forEach((server) => server.kill()));
process.on('SIGINT', () => process.exit(130));

/** Runs a command and fails when it does. */
function run(folder, command, env = {}) {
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

const isInUse = (port) =>
  new Promise((answer) => {
    const socket = connect({ port, host: 'localhost' });
    socket.on('connect', () => {
      socket.destroy();
      answer(true);
    });
    socket.on('error', () => answer(false));
  });

/** Starts a server and waits until it answers. Its output goes to a file. */
async function startServer(name, { folder, args, env, port, url }) {
  if (await isInUse(port)) throw new Error(`Port ${port} is already in use`);
  const log = raw('e2e', `${name}.log`);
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

async function assertDatabaseRuns() {
  if (await isInUse(DATABASE_PORT)) return;
  throw new Error(
    'The test database is not running. Start it: docker compose up -d --wait db_test',
  );
}

function startEmpty(suite) {
  rmSync(raw(suite), { recursive: true, force: true });
  mkdirSync(raw(suite), { recursive: true });
}

/** Writes a report that is committed. One with private text is left out, and the suite fails. */
function publish(suite, file, content) {
  const text = removeProjectPath(content, root);
  const found = findPrivateText(text, privateText);
  if (found.length > 0) throw new Error(`${suite}/${file} contains ${found.join(', ')}`);
  mkdirSync(published(suite), { recursive: true });
  writeFileSync(published(suite, file), text);
}

const readRaw = (...path) => readFileSync(raw(...path), 'utf8');
const readRawJson = (...path) => JSON.parse(readRaw(...path));

const suites = {
  backend: {
    async run() {
      startEmpty('backend');
      await assertDatabaseRuns();
      await run('backend', 'npm run test:report', {
        DATABASE_URL: databaseUrl('tickets_e2e'), // Only has to differ from the next one.
        DATABASE_URL_TEST: databaseUrl('tickets_test'),
      });
    },
    publish() {
      publish('backend', 'index.html', readRaw('backend', 'index.html'));
      publish('backend', 'coverage-summary.txt', readRaw('backend', 'coverage', 'summary.txt'));
    },
    summarise() {
      const results = readRawJson('backend', 'results.json');
      const part = (name, folder) => ({
        name,
        report: 'backend/index.html',
        totals: readTotals(results, folder),
      });
      const coverage = readCoverage(readRawJson('backend', 'coverage', 'coverage-summary.json'));
      return [
        part('Backend, unit', 'tests/unit/'),
        part('Backend, integration', 'tests/integration/'),
      ].map((suite) => ({ ...suite, coverage }));
    },
  },

  frontend: {
    async run() {
      startEmpty('frontend');
      await run('frontend', 'npm run test:report');
    },
    publish() {
      const report = renderVitestReport(readRawJson('frontend', 'results.json'));
      publish('frontend', 'index.html', report);
      publish('frontend', 'coverage-summary.txt', readRaw('frontend', 'coverage', 'summary.txt'));
    },
    summarise() {
      return [
        {
          name: 'Frontend',
          report: 'frontend/index.html',
          totals: readTotals(readRawJson('frontend', 'results.json')),
          coverage: readCoverage(readRawJson('frontend', 'coverage', 'coverage-summary.json')),
        },
      ];
    },
  },

  e2e: {
    async run() {
      startEmpty('e2e');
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
        });
        await startServer('website', {
          folder: 'frontend',
          args: [
            'node_modules/vite/bin/vite.js',
            ...['preview', '--port', String(WEBSITE_PORT), '--outDir', raw('website')],
          ],
          port: WEBSITE_PORT,
          url: WEBSITE_URL,
        });
        await run('e2e', 'npm run e2e:headless', {
          ...admin,
          BASE_URL: WEBSITE_URL,
          API_URL,
          REPORT_DIR: raw('e2e'),
          REPORT_JSON: 'true',
        });
      } finally {
        servers.forEach((server) => server.kill());
      }
    },
    publish() {
      publish('e2e', 'index.html', readRaw('e2e', 'index.html'));
    },
    summarise() {
      const totals = readMochaTotals(readRawJson('e2e', 'index.json'));
      return [{ name: 'Browser (Selenium)', report: 'e2e/index.html', totals }];
    },
  },
};

const names = process.argv.slice(2);
const unknown = names.filter((name) => !Object.hasOwn(suites, name));
if (unknown.length > 0) {
  console.error(`Unknown: ${unknown.join(', ')}. Choose from ${Object.keys(suites).join(', ')}.`);
  process.exit(2);
}
const chosen = names.length > 0 ? names : Object.keys(suites);

const results = await runSuites(
  chosen.map((name) => ({
    name,
    run: () => {
      console.log(`\n=== ${name} ===`);
      return suites[name].run();
    },
    publish: suites[name].publish,
  })),
);

/** A suite that broke before its first test has no results. */
function summarise(name) {
  try {
    return suites[name].summarise();
  } catch {
    return [{ name, report: '', totals: null }];
  }
}

const summary = renderSummary(chosen.flatMap(summarise), new Date());
console.log(`\n${summary}`);
if (chosen.length === Object.keys(suites).length) writeFileSync(published('summary.md'), summary);

for (const { name, error } of results) console.log(`${error ? '✗' : '✓'} ${name} ${error ?? ''}`);
process.exitCode = results.some(({ error }) => error) ? 1 : 0;
