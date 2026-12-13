// The smoke test for a deployed site. It talks to the API and the website without a browser.
module.exports = {
  import: 'tsx',
  spec: ['smoke/**/*.smoke.ts'],
  timeout: 120_000, // A sleeping server needs about a minute.
  bail: true,
};
