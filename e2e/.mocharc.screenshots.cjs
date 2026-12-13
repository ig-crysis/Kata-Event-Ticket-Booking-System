// Takes the screenshots for the README. "npm run screenshots" in the main folder starts the site for it.
module.exports = {
  import: 'tsx',
  require: ['support/checkServers.ts'],
  spec: ['screenshots/**/*.shots.ts'],
  timeout: 120_000, // A sleeping server needs about a minute.
};
