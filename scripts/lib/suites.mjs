/**
 * Runs all suites one after the other, also when one of them fails.
 * @param {{ name: string, run: () => Promise<void> }[]} _suites
 * @returns {Promise<{ name: string, error: string | null }[]>}
 */
export async function runSuites(_suites) {
  throw new Error('Not implemented');
}
