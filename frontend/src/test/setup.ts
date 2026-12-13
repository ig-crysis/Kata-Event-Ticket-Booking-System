import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

// A page can still send a request when its test is over. On the network it would fail and be tried again
// during a later test, so without a mock a request just never gets an answer.
globalThis.fetch = () => new Promise(() => undefined);

window.scrollTo = () => undefined; // jsdom has no layout, so it can only complain about this.

configure({ asyncUtilTimeout: 5000 }); // Slow computers, such as those of the CI, need more than 1 second.

afterEach(() => {
  cleanup();
  localStorage.clear();
});
