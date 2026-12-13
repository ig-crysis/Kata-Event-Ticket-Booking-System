import { formatTime } from './dates.mjs';

/** @typedef {{ total: number, passed: number, failed: number, skipped: number }} Totals */
/** @typedef {{ statements: number, branches: number, functions: number, lines: number }} Coverage */

/**
 * The totals of a JSON report of Jest or Vitest. With a folder, only the tests of the files in it.
 * @param {object} results
 * @param {string} [folder]
 * @returns {Totals}
 */
export function readTotals(results, folder = '') {
  const statuses = results.testResults
    .filter(({ name }) => name.replaceAll('\\', '/').includes(folder))
    .flatMap(({ assertionResults }) => assertionResults.map(({ status }) => status));
  const total = statuses.length;
  const passed = statuses.filter((status) => status === 'passed').length;
  const failed = statuses.filter((status) => status === 'failed').length;
  return { total, passed, failed, skipped: total - passed - failed };
}

/**
 * The totals of a JSON report of Mochawesome.
 * @param {object} results
 * @returns {Totals}
 */
export function readMochaTotals({ stats }) {
  return {
    total: stats.testsRegistered,
    passed: stats.passes,
    failed: stats.failures,
    skipped: stats.pending + stats.skipped,
  };
}

/**
 * The percentages of a "coverage-summary.json".
 * @param {object} summary
 * @returns {Coverage}
 */
export function readCoverage({ total }) {
  const { statements, branches, functions, lines } = total;
  return {
    statements: statements.pct,
    branches: branches.pct,
    functions: functions.pct,
    lines: lines.pct,
  };
}

const COLUMNS = [
  'Suite',
  'Total',
  'Passed',
  'Failed',
  'Skipped',
  'Statements',
  'Branches',
  'Functions',
  'Lines',
  'Report',
];

const row = (cells) => `| ${cells.join(' | ')} |`;

/**
 * The table that is committed next to the reports.
 * @param {{ name: string, report: string, totals: Totals | null, coverage?: Coverage }[]} suites
 * @param {Date} date
 * @returns {string}
 */
export function renderSummary(suites, date) {
  const rows = suites.map(({ name, report, totals, coverage }) => {
    if (!totals) return row([name, 'no result', ...Array(7).fill('–'), '–']);
    const { total, passed, failed, skipped } = totals;
    const percentages = coverage
      ? [coverage.statements, coverage.branches, coverage.functions, coverage.lines].map(
          (percentage) => `${percentage}%`,
        )
      : Array(4).fill('–');
    return row([name, total, passed, failed, skipped, ...percentages, `[Report](${report})`]);
  });

  const isComplete = suites.every(({ totals }) => totals);
  const sum = (key) => suites.reduce((count, { totals }) => count + totals[key], 0);
  const all = isComplete
    ? [sum('total'), sum('passed'), sum('failed'), sum('skipped')]
    : ['incomplete', '–', '–', '–'];

  return [
    '# Last full test run',
    '',
    `Written by \`npm run test:all\` on ${formatTime(date)}. Do not edit it by hand.`,
    '',
    row(COLUMNS),
    row(COLUMNS.map(() => '---')),
    ...rows,
    row(['**All**', ...all, ...Array(5).fill('–')]),
    '',
  ].join('\n');
}
