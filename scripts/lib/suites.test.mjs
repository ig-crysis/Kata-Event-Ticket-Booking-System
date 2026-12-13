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

  it('publishes the report of every suite, above all of one that failed', async () => {
    const published = [];
    const suite = (name, run) => ({ name, run, publish: () => published.push(name) });

    const results = await runSuites([
      suite('a', () => Promise.reject(new Error('2 tests failed'))),
      suite('b', async () => {}),
    ]);

    assert.deepEqual(published, ['a', 'b']);
    assert.equal(results[0].error, '2 tests failed');
  });

  it('fails when only the report cannot be published', async () => {
    const publish = () => {
      throw new Error('a password was found');
    };

    const results = await runSuites([{ name: 'a', run: async () => {}, publish }]);

    assert.deepEqual(results, [{ name: 'a', error: 'a password was found' }]);
  });

  it('never hides why the tests failed behind a problem with the report', async () => {
    const publish = () => {
      throw new Error('no report');
    };

    const results = await runSuites([
      { name: 'a', run: () => Promise.reject(new Error('2 tests failed')), publish },
    ]);

    assert.deepEqual(results, [{ name: 'a', error: '2 tests failed; no report' }]);
  });
});
