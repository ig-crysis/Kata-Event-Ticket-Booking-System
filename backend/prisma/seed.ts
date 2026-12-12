import 'dotenv/config';

import { PrismaClient } from '@prisma/client';

import { loadAdminConfig } from '../src/config/config';
import { BcryptPasswordHasher } from '../src/lib/bcryptPasswordHasher';
import { seedAdmin } from '../src/modules/auth/seedAdmin';
import { PrismaUserRepository } from '../src/modules/auth/user.repository';

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const result = await seedAdmin(
      loadAdminConfig(process.env),
      new PrismaUserRepository(prisma),
      new BcryptPasswordHasher(),
    );
    console.log(`Admin: ${result}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
