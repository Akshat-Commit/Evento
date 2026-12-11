import { PrismaClient } from '@prisma/client';
import { UserRecord } from './user.types';

/** Storage operations for users. The service depends on this interface, not on Prisma. */
export interface UserRepository {
  create(data: { name: string; email: string; passwordHash: string }): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
}

/** UserRepository backed by the Prisma database client. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: PrismaClient) {}

  create(data: { name: string; email: string; passwordHash: string }): Promise<UserRecord> {
    return this.db.user.create({ data });
  }

  findByEmail(email: string): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { email } });
  }
}
