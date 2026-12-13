import { formatTime } from './dates.mjs';

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** One slash of any kind. In JSON a backslash is written twice. */
const SLASH = String.raw`(?:\\+|/)`;

/**
 * Makes the paths inside the project relative, such as "D:\\project\\e2e\\a.ts" to "e2e\\a.ts".
 * @param {string} text
 * @param {string} root
 * @returns {string}
 */
export function removeProjectPath(text, root) {
  const folder = root.split(/[\\/]/).map(escapeRegExp).join(SLASH);
  const anyForm = new RegExp(`(?:file:///?)?${folder}(?:(${SLASH})|(?![\\w-]))`, 'gi');
  return text.replace(anyForm, (_path, slash) => (slash ? '' : '.'));
}

const HOME_FOLDER = new RegExp(
  String.raw`\b[A-Z]:${SLASH}Users${SLASH}|(?<![\w.])/(?:home|Users)/[^/\s"']+/`,
);
// A second folder is needed, because minified code has text that looks like a short path.
const OTHER_PATH = new RegExp(String.raw`\b(?:[A-Za-z]:\\+|[A-Z]:/)(?!Users\b)[\w .-]{2,}${SLASH}`);

/**
 * What must not be in a report that is committed. The answer never repeats the private text itself.
 * @param {string} text
 * @param {{ userName?: string, secrets: string[] }} options
 * @returns {string[]}
 */
export function findPrivateText(text, { userName, secrets }) {
  const found = [];
  if (HOME_FOLDER.test(text)) found.push('a path of a home folder');
  if (OTHER_PATH.test(text)) found.push('a path of this computer');
  if (userName && new RegExp(`(?<!\\w)${escapeRegExp(userName)}(?!\\w)`, 'i').test(text)) {
    found.push('the name of the user');
  }
  if (secrets.some((secret) => secret && text.includes(secret))) {
    found.push('a password or secret');
  }
  return found;
}

const escapeHtml = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const STYLE = `
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; }
  summary { cursor: pointer; padding: 0.25rem 0; font-weight: 600; }
  ul { list-style: none; margin: 0 0 1rem; padding-left: 1rem; }
  pre { white-space: pre-wrap; background: #fbeaea; padding: 0.5rem; }
  small { color: #555; }
  .failed { color: #a1122b; }
  .skipped { color: #6b5500; }`;

const MARKS = { passed: '✓', failed: '✗' };

function renderTest({ ancestorTitles, title, status, duration, failureMessages = [] }) {
  const name = escapeHtml([...ancestorTitles, title].join(' › '));
  const time = duration === undefined ? '' : ` <small>${Math.round(duration)} ms</small>`;
  const isKnown = status in MARKS;
  const errors = failureMessages.map((message) => `<pre>${escapeHtml(message)}</pre>`).join('');
  return `<li class="${isKnown ? status : 'skipped'}">${MARKS[status] ?? '–'} ${name}${time}${errors}</li>`;
}

function renderFile({ name, status, message, assertionResults }) {
  const hasFailed = status === 'failed';
  return [
    `<details${hasFailed ? ' open' : ''}>`,
    `<summary${hasFailed ? ' class="failed"' : ''}>${escapeHtml(name)} (${assertionResults.length})</summary>`,
    message ? `<pre>${escapeHtml(message)}</pre>` : '',
    `<ul>${assertionResults.map(renderTest).join('\n')}</ul>`,
    '</details>',
  ].join('\n');
}

/**
 * A page with every test of a Vitest run, made from its JSON report.
 * @param {object} results
 * @returns {string}
 */
export function renderVitestReport(results) {
  const { numTotalTests, numPassedTests, numFailedTests, startTime, testResults } = results;
  const skipped = numTotalTests - numPassedTests - numFailedTests;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Frontend test report</title>
<style>${STYLE}
</style>
</head>
<body>
<h1>Frontend test report</h1>
<p><strong>${numTotalTests} tests: ${numPassedTests} passed, ${numFailedTests} failed, ${skipped} skipped</strong><br>
${testResults.length} files, ${formatTime(new Date(startTime))}</p>
${testResults.map(renderFile).join('\n')}
</body>
</html>
`;
}
