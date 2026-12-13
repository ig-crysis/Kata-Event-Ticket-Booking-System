// Runs the backend, frontend and browser tests and renews their reports in docs/test-reports.
// Usage: node scripts/testAll.mjs [backend|frontend|e2e ...]   (without a name: all of them)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { join } from 'node:path';

import { findPrivateText, removeProjectPath, renderVitestReport } from './lib/reports.mjs';
import { readCoverage, readMochaTotals, readTotals, renderSummary } from './lib/results.mjs';
import {
  assertDatabaseRuns,
  databaseUrl,
  raw,
  root,
  run,
  secrets,
  startEmpty,
  withSite,
} from './lib/site.mjs';
import { runSuites } from './lib/suites.mjs';

const published = (...path) => join(root, 'docs', 'test-reports', ...path);

const privateText = {
  // In CI the name is a common word, such as "runner".
  userName: process.env.CI ? undefined : userInfo().username,
  secrets,
};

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
    run() {
      return withSite('e2e', (env) =>
        run('e2e', 'npm run e2e:headless', { ...env, REPORT_DIR: raw('e2e'), REPORT_JSON: 'true' }),
      );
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
