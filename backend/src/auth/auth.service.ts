import { ConflictError } from '../errors/app.errors';
import { PasswordHasher } from './password.hasher';
import { UserRepository } from './user.repository';
import { PublicUser, RegisterInput, toPublicUser } from './user.types';

/**
 * Business rules for accounts: registering (and later, logging in).
 * Knows nothing about HTTP or Prisma, so it can be unit-tested with fakes.
 */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(input: RegisterInput): Promise<PublicUser> {
    const existingUser = await this.users.findByEmail(input.email);
    if (existingUser) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = await this.users.create({ name: input.name, email: input.email, passwordHash });
    return toPublicUser(user);
  }
}
