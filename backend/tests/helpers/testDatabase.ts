import { PrismaClient } from '@prisma/client';

import { testDatabaseUrl } from './testDatabaseUrl';

export const prisma = new PrismaClient({ datasourceUrl: testDatabaseUrl() });

export async function truncateAllTables(): Promise<void> {
  await prisma.$executeRaw`TRUNCATE TABLE bookings, events, users CASCADE`;
}
