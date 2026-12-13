import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

import { BcryptPasswordHasher } from '../src/lib/bcryptPasswordHasher';
import { SystemClock } from '../src/lib/systemClock';
import { PrismaUserRepository } from '../src/modules/auth/user.repository';
import { seedDemoEvents } from './demoEvents';
import { DEMO_USER, seedDemoUser } from './demoUser';

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const events = await seedDemoEvents(prisma, new SystemClock().now());
    const user = await seedDemoUser(new PrismaUserRepository(prisma), new BcryptPasswordHasher());
    console.log(`Demo events: ${events.added} added, ${events.moved} moved to a new date`);
    console.log(`Demo user ${DEMO_USER.email}: ${user}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
