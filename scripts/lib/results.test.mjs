import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { readCoverage, readMochaTotals, readTotals, renderSummary } from './results.mjs';

const tests = (...statuses) => statuses.map((status) => ({ status }));

describe('readTotals', () => {
  const results = {
    testResults: [
      { name: 'D:\\x\\tests\\unit\\a.test.ts', assertionResults: tests('passed', 'failed') },
      {
        name: '/x/tests/integration/b.test.ts',
        assertionResults: tests('passed', 'pending', 'todo', 'skipped'),
      },
    ],
  };

  it('counts all tests', () => {
    assert.deepEqual(readTotals(results), { total: 6, passed: 2, failed: 1, skipped: 3 });
  });

  it('counts the tests of one folder, with any kind of slash', () => {
    assert.deepEqual(readTotals(results, 'tests/unit'), {
      total: 2,
      passed: 1,
      failed: 1,
      skipped: 0,
    });
    assert.equal(readTotals(results, 'tests/integration').total, 4);
  });
});

describe('readMochaTotals', () => {
  it('counts skipped tests too', () => {
    const stats = { testsRegistered: 10, passes: 6, failures: 1, pending: 1, skipped: 2 };

    assert.deepEqual(readMochaTotals({ stats }), { total: 10, passed: 6, failed: 1, skipped: 3 });
  });
});

describe('readCoverage', () => {
  it('takes the percentages of all files together', () => {
    const total = Object.fromEntries(
      ['statements', 'branches', 'functions', 'lines'].map((key, index) => [
        key,
        { pct: 97.12 + index },
      ]),
    );

    assert.deepEqual(readCoverage({ total, 'a.ts': {} }), {
      statements: 97.12,
      branches: 98.12,
      functions: 99.12,
      lines: 100.12,
    });
  });
});

describe('renderSummary', () => {
  const date = new Date('2030-01-05T14:00:59Z');
  const passed = { total: 2, passed: 2, failed: 0, skipped: 0 };

  it('shows a row for each suite and one for all', () => {
    const text = renderSummary(
      [
        {
          name: 'Backend',
          report: 'backend/index.html',
          totals: { total: 3, passed: 1, failed: 1, skipped: 1 },
          coverage: { statements: 99, branches: 97.5, functions: 98, lines: 100 },
        },
        { name: 'Browser', report: 'e2e/index.html', totals: passed },
      ],
      date,
    );

    assert.match(text, /2030-01-05 14:00 UTC/);
    assert.match(
      text,
      /\| Backend \| 3 \| 1 \| 1 \| 1 \| 99% \| 97\.5% \| 98% \| 100% \| \[Report\]\(backend\/index\.html\) \|/,
    );
    assert.match(
      text,
      /\| Browser \| 2 \| 2 \| 0 \| 0 \| – \| – \| – \| – \| \[Report\]\(e2e\/index\.html\) \|/,
    );
    assert.match(text, /\| \*\*All\*\* \| 5 \| 3 \| 1 \| 1 \|/);
  });

  it('never hides a suite that gave no result', () => {
    const text = renderSummary(
      [
        { name: 'Backend', report: 'backend/index.html', totals: null },
        { name: 'Browser', report: 'e2e/index.html', totals: passed },
      ],
      date,
    );

    assert.match(text, /\| Backend \| no result \|/);
    assert.match(text, /\| \*\*All\*\* \| incomplete \|/);
  });
});
