import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { runSuites } from './suites.mjs';

describe('runSuites', () => {
  it('runs every suite in order, one at a time', async () => {
    const steps = [];
    const suite = (name) => ({
      name,
      run: async () => {
        steps.push(`${name} starts`);
        await new Promise((resolve) => setTimeout(resolve, 5));
        steps.push(`${name} ends`);
      },
    });

    const results = await runSuites([suite('a'), suite('b')]);

    assert.deepEqual(steps, ['a starts', 'a ends', 'b starts', 'b ends']);
    assert.deepEqual(results, [
      { name: 'a', error: null },
      { name: 'b', error: null },
    ]);
  });

  it('goes on after a suite that fails, and keeps the reason', async () => {
    let hasRun = false;

    const results = await runSuites([
      { name: 'a', run: () => Promise.reject(new Error('2 tests failed')) },
      {
        name: 'b',
        run: async () => {
          hasRun = true;
        },
      },
    ]);

    assert.equal(hasRun, true);
    assert.deepEqual(results, [
      { name: 'a', error: '2 tests failed' },
      { name: 'b', error: null },
    ]);
  });
});
