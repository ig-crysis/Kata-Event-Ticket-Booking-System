import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

import { SystemClock } from '../src/lib/systemClock';
import { PrismaEventRepository } from '../src/modules/events/event.repository';
import { seedDemoEvents } from './demoEvents';

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const added = await seedDemoEvents(new PrismaEventRepository(prisma), new SystemClock().now());
    console.log(`Demo events added: ${added}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
