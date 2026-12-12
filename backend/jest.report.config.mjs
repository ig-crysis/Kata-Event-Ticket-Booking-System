import config from './jest.config.js';

const reportFolder = '../docs/test-reports/backend';

/** Runs the same tests as jest.config.js and also writes the report that is committed. */
export default {
  ...config,
  coverageReporters: [
    'text-summary',
    ['text', { file: `../${reportFolder}/coverage-summary.txt`, maxCols: 120 }],
  ],
  reporters: [
    'default',
    [
      'jest-html-reporters',
      {
        publicPath: reportFolder,
        filename: 'index.html',
        pageTitle: 'Backend test report',
        inlineSource: true,
        hideIcon: true,
      },
    ],
  ],
};
