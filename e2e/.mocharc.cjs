const reportDir = process.env.REPORT_DIR || 'reports/tmp';

module.exports = {
  import: 'tsx',
  require: ['support/checkServers.ts'],
  spec: ['specs/**/*.spec.ts'],
  timeout: 60_000,
  reporter: 'mochawesome',
  'reporter-option': [
    `reportDir=${reportDir}`,
    'reportFilename=index',
    'reportTitle=Tearline browser tests',
    'reportPageTitle=Tearline browser tests',
    'inlineAssets=true',
    `json=${process.env.REPORT_JSON === 'true'}`,
    'charts=false',
  ],
};
