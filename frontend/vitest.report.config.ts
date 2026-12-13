import { defineConfig, mergeConfig } from 'vitest/config';

import viteConfig from './vite.config.ts';

// Not committed. "npm run test:all" in the main folder makes the reports in docs/test-reports from it.
const outputFolder = '../.test-output/frontend';

/** Runs the same tests as vite.config.ts and also writes reports. */
export default defineConfig((env) =>
  mergeConfig(viteConfig(env), {
    test: {
      reporters: ['default', 'json'],
      outputFile: { json: `${outputFolder}/results.json` },
      coverage: {
        reportOnFailure: true,
        reportsDirectory: `${outputFolder}/coverage`,
        reporter: ['text-summary', 'json-summary', ['text', { file: 'summary.txt', maxCols: 120 }]],
      },
    },
  }),
);
