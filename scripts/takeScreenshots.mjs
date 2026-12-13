// Takes the local screenshots of the README, with a new database that has only the demo data.
import { run, withSite } from './lib/site.mjs';

await withSite('screenshots', (env) => run('e2e', 'npm run screenshots', env));
