/**
 * Makes the paths inside the project relative, such as "D:\\project\\e2e\\a.ts" to "e2e\\a.ts".
 * @param {string} _text
 * @param {string} _root
 * @returns {string}
 */
export function removeProjectPath(_text, _root) {
  throw new Error('Not implemented');
}

/**
 * What must not be in a report that is committed. The answer never repeats the private text itself.
 * @param {string} _text
 * @param {{ userName?: string, secrets: string[] }} _options
 * @returns {string[]}
 */
export function findPrivateText(_text, _options) {
  throw new Error('Not implemented');
}

/**
 * A page with every test of a Vitest run, made from its JSON report.
 * @param {object} _results
 * @returns {string}
 */
export function renderVitestReport(_results) {
  throw new Error('Not implemented');
}
