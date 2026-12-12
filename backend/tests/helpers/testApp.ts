import { type AppOptions, createApp } from '../../src/app';
import { createDependencies } from '../../src/dependencies';
import type { Clock } from '../../src/domain/clock';
import { SystemClock } from '../../src/lib/systemClock';
import { prisma } from './testDatabase';

export const testJwt = { secret: 'integration-test-secret', expiresIn: '1h' };

export const testAppOptions: AppOptions = {
  corsOrigins: ['http://localhost:5173', 'https://tickets.example.com'],
  authRateLimit: 100,
  trustedProxies: 0,
  logRequests: false,
};

/** The real app on the test database, with a low bcrypt cost for speed. */
export function createTestApp(clock: Clock = new SystemClock(), options: Partial<AppOptions> = {}) {
  return createApp(createDependencies({ prisma, clock, jwt: testJwt, bcryptCost: 4 }), {
    ...testAppOptions,
    ...options,
  });
}
