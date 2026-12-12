import { execSync } from 'node:child_process';
import path from 'node:path';

import { testDatabaseUrl } from './testDatabaseUrl';

export function migrateTestDatabase(): void {
  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '../..'),
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
    stdio: 'pipe',
  });
}
