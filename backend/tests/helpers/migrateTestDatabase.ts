import { execSync } from 'node:child_process';
import path from 'node:path';

import { testDatabaseUrl } from './testDatabaseUrl';

export function migrateTestDatabase(): void {
  const url = testDatabaseUrl();
  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '../..'),
    // Prisma migrates DIRECT_URL, which is the development database in .env.
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    stdio: 'pipe',
  });
}
