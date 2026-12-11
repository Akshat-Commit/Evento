import { Prisma } from '@prisma/client';

/** Prisma's error code for "a value that must be unique already exists". */
const UNIQUE_CONSTRAINT_FAILED = 'P2002';

/** True when a database write failed because of a @unique column (e.g. a duplicate email). */
export function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === UNIQUE_CONSTRAINT_FAILED
  );
}
