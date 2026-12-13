import config from './jest.config.js';

// Not committed. "npm run test:all" in the main folder makes the reports in docs/test-reports from it.
const outputFolder = '../.test-output/backend';

/** Runs the same tests as jest.config.js and also writes reports. */
export default {
  ...config,
  coverageDirectory: `${outputFolder}/coverage`,
  coverageReporters: [
    'text-summary',
    'json-summary',
    ['text', { file: 'summary.txt', maxCols: 120 }],
  ],
  reporters: [
    'default',
    [
      'jest-html-reporters',
      {
        publicPath: outputFolder,
        filename: 'index.html',
        pageTitle: 'Backend test report',
        inlineSource: true,
        hideIcon: true,
      },
    ],
  ],
};
