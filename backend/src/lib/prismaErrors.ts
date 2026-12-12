import { Prisma } from '@prisma/client';

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** True when the database refused a value because a unique index already holds it. */
export function isUniqueViolation(error: unknown): boolean {
  return hasCode(error, 'P2002');
}

/** True when the record to change or delete does not exist. */
export function isMissingRecord(error: unknown): boolean {
  return hasCode(error, 'P2025');
}

/** True when a foreign key points to a missing record, or still points to the record to delete. */
export function isBrokenReference(error: unknown): boolean {
  return hasCode(error, 'P2003');
}
