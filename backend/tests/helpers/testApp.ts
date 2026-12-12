import { createApp } from '../../src/app';
import { createDependencies } from '../../src/dependencies';
import { SystemClock } from '../../src/lib/systemClock';
import { prisma } from './testDatabase';

export const testJwt = { secret: 'integration-test-secret', expiresIn: '1h' };

/** The real app on the test database, with a low bcrypt cost for speed. */
export function createTestApp() {
  return createApp(
    createDependencies({ prisma, clock: new SystemClock(), jwt: testJwt, bcryptCost: 4 }),
  );
}
