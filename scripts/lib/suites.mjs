const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/**
 * Runs all suites one after the other and publishes their reports, also when one of them fails.
 * @param {{ name: string, run: () => Promise<void>, publish?: () => void }[]} suites
 * @returns {Promise<{ name: string, error: string | null }[]>}
 */
export async function runSuites(suites) {
  const results = [];
  for (const { name, run, publish } of suites) {
    const errors = [];
    for (const step of [run, publish]) {
      try {
        await step?.();
      } catch (error) {
        errors.push(messageOf(error));
      }
    }
    results.push({ name, error: errors.join('; ') || null });
  }
  return results;
}
