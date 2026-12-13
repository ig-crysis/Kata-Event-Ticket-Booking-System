/** @typedef {{ total: number, passed: number, failed: number, skipped: number }} Totals */
/** @typedef {{ statements: number, branches: number, functions: number, lines: number }} Coverage */

/**
 * The totals of a JSON report of Jest or Vitest. With a folder, only the tests of the files in it.
 * @param {object} _results
 * @param {string} [_folder]
 * @returns {Totals}
 */
export function readTotals(_results, _folder) {
  throw new Error('Not implemented');
}

/**
 * The totals of a JSON report of Mochawesome.
 * @param {object} _results
 * @returns {Totals}
 */
export function readMochaTotals(_results) {
  throw new Error('Not implemented');
}

/**
 * The percentages of a "coverage-summary.json".
 * @param {object} _summary
 * @returns {Coverage}
 */
export function readCoverage(_summary) {
  throw new Error('Not implemented');
}

/**
 * The table that is committed next to the reports.
 * @param {{ name: string, report: string, totals: Totals | null, coverage?: Coverage }[]} _suites
 * @param {Date} _date
 * @returns {string}
 */
export function renderSummary(_suites, _date) {
  throw new Error('Not implemented');
}
