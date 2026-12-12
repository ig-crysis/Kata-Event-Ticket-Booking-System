import { prisma, truncateAllTables } from './testDatabase';

beforeEach(truncateAllTables);

afterAll(async () => {
  await prisma.$disconnect();
});
