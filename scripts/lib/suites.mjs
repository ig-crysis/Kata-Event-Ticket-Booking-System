/**
 * Runs all suites one after the other, also when one of them fails.
 * @param {{ name: string, run: () => Promise<void> }[]} suites
 * @returns {Promise<{ name: string, error: string | null }[]>}
 */
export async function runSuites(suites) {
  const results = [];
  for (const { name, run } of suites) {
    try {
      await run();
      results.push({ name, error: null });
    } catch (error) {
      results.push({ name, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return results;
}
