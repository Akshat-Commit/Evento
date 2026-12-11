import { PrismaClient } from '@prisma/client';
import { isUniqueConstraintError } from '../db/prisma.errors';
import { ConflictError } from '../errors/app.errors';
import { NewUser, UserRecord } from './user.types';

/** Storage operations for users. The service depends on this interface, not on Prisma. */
export interface UserRepository {
  /** Saves a new user. Throws ConflictError if the email is already taken. */
  create(data: NewUser): Promise<UserRecord>;
  findByEmail(email: string): Promise<UserRecord | null>;
}

/** UserRepository backed by the Prisma database client. */
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(data: NewUser): Promise<UserRecord> {
    try {
      return await this.db.user.create({ data });
    } catch (error) {
      // Two sign-ups with the same email at the same moment can both pass the
      // service's check; the database's unique rule catches the second one.
      if (isUniqueConstraintError(error)) {
        throw new ConflictError('Email is already registered');
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { email } });
  }
}
