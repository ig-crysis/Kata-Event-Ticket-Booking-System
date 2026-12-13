import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { findPrivateText, removeProjectPath, renderVitestReport } from './reports.mjs';

describe('removeProjectPath', () => {
  const windows = 'D:\\Work\\tickets';

  for (const [name, text, expected] of [
    ['a path', 'at D:\\Work\\tickets\\e2e\\a.ts:3', 'at e2e\\a.ts:3'],
    ['a path in JSON', '"D:\\\\Work\\\\tickets\\\\e2e\\\\a.ts"', '"e2e\\\\a.ts"'],
    ['a path with slashes', 'D:/Work/tickets/e2e/a.ts', 'e2e/a.ts'],
    ['a file address', 'file:///D:/Work/tickets/e2e/a.ts', 'e2e/a.ts'],
    ['another letter case', 'd:\\work\\Tickets\\e2e\\a.ts', 'e2e\\a.ts'],
    ['the folder itself', '"rootDir":"D:\\\\Work\\\\tickets"', '"rootDir":"."'],
    ['a longer folder name', 'D:\\Work\\tickets2\\a.ts', 'D:\\Work\\tickets2\\a.ts'],
  ]) {
    it(`handles ${name}`, () => {
      assert.equal(removeProjectPath(text, windows), expected);
    });
  }

  it('handles the paths of Linux and macOS', () => {
    assert.equal(
      removeProjectPath(
        'at /home/max/tickets/e2e/a.ts, file:///home/max/tickets/b.ts',
        '/home/max/tickets',
      ),
      'at e2e/a.ts, b.ts',
    );
  });
});

describe('findPrivateText', () => {
  const options = { userName: 'Max.M', secrets: ['s3cret-pass', ''] };

  for (const [name, text, expected] of [
    ['nothing', 'passed e2e\\specs\\a.ts "maximum" maxim', []],
    ['a home folder on Windows', 'C:\\\\Users\\\\someone\\\\a.ts', ['a path of a home folder']],
    ['a home folder on Linux', '"/home/someone/a.ts"', ['a path of a home folder']],
    ['a home folder on macOS', 'at /Users/someone/a.ts', ['a path of a home folder']],
    ['another absolute path', 'D:\\\\Other\\\\a.ts', ['a path of this computer']],
    ['the user name in any letter case', 'by max.m', ['the name of the user']],
    ['a password', 'password: s3cret-pass', ['a password or secret']],
  ]) {
    it(`finds ${name}`, () => {
      assert.deepEqual(findPrivateText(text, options), expected);
    });
  }

  it('does not mistake addresses and escaped text for a path', () => {
    const text =
      'http://localhost:5173/login {"begin:/\\n"} e:\\n\\n "/api/users/1" GET /users/home/';
    assert.deepEqual(findPrivateText(text, options), []);
  });

  it('works without the name of the user', () => {
    assert.deepEqual(findPrivateText('runner', { secrets: [] }), []);
  });
});

describe('renderVitestReport', () => {
  const results = {
    numTotalTests: 3,
    numPassedTests: 1,
    numFailedTests: 1,
    numPendingTests: 1,
    numTodoTests: 0,
    startTime: Date.parse('2030-01-05T14:00:00Z'),
    testResults: [
      {
        name: 'D:/Work/tickets/frontend/src/a.test.ts',
        status: 'failed',
        message: '',
        assertionResults: [
          {
            ancestorTitles: ['Card', 'when sold out'],
            title: 'shows <b>',
            status: 'passed',
            duration: 12.3,
          },
          {
            ancestorTitles: ['Card'],
            title: 'breaks',
            status: 'failed',
            failureMessages: ['Error: 1 < 2'],
          },
          { ancestorTitles: [], title: 'waits', status: 'skipped' },
        ],
      },
      {
        name: 'D:/Work/tickets/frontend/src/b.test.ts',
        status: 'failed',
        message: 'Cannot find module',
        assertionResults: [],
      },
    ],
  };

  it('shows the totals and every test with its group, result and time', () => {
    const page = renderVitestReport(results);

    assert.match(page, /^<!doctype html>/);
    assert.match(page, /3 tests/);
    assert.match(page, /1 passed/);
    assert.match(page, /1 failed/);
    assert.match(page, /1 skipped/);
    assert.match(page, /2030-01-05 14:00 UTC/);
    assert.match(page, /Card › when sold out › shows/);
    assert.match(page, /12 ms/);
    assert.match(page, /a\.test\.ts/);
  });

  it('shows why a test or a whole file failed', () => {
    const page = renderVitestReport(results);

    assert.match(page, /Error: 1 &lt; 2/);
    assert.match(page, /Cannot find module/);
  });

  it('never treats the title of a test as HTML', () => {
    const page = renderVitestReport(results);

    assert.match(page, /shows &lt;b&gt;/);
    assert.doesNotMatch(page, /shows <b>/);
  });
});
