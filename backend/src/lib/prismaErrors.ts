import { Prisma } from '@prisma/client';

/** True when the database refused a value because a unique index already holds it. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
