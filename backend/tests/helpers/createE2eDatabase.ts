import { PrismaClient } from '@prisma/client';

import { e2eDatabaseUrl } from './e2eDatabaseUrl';

/** Replaces the database of the browser tests with an empty one. Migrations and seeds come after it. */
async function main(): Promise<void> {
  // PostgreSQL cannot delete the database of its own connection, so this one goes to "postgres".
  const server = new URL(e2eDatabaseUrl(process.env));
  server.pathname = '/postgres';
  const prisma = new PrismaClient({ datasourceUrl: server.href });
  try {
    await prisma.$executeRaw`DROP DATABASE IF EXISTS tickets_e2e WITH (FORCE)`;
    await prisma.$executeRaw`CREATE DATABASE tickets_e2e`;
    console.log('The database tickets_e2e is empty.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
