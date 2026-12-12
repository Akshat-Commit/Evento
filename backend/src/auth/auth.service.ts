import { ConflictError, UnauthorizedError } from '../errors/app.errors';
import { systemClock } from '../shared/clock';
import { LoginThrottle } from './login.throttle';
import { PasswordHasher } from './password.hasher';
import { TokenService } from './token.service';
import { UserRepository } from './user.repository';
import { LoginInput, LoginResult, PublicUser, RegisterInput, toPublicUser } from './user.types';

/**
 * Business rules for accounts: registering and logging in.
 * Knows nothing about HTTP, Prisma or JWT libraries, so it can be unit-tested with fakes.
 */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly loginThrottle = new LoginThrottle(systemClock),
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

  async login(input: LoginInput): Promise<LoginResult> {
    this.loginThrottle.assertAllowed(input.email);

    const user = await this.users.findByEmail(input.email);
    // Always run the password check, even for unknown emails, so the response
    // time does not reveal whether an account exists.
    const passwordMatches = await this.passwordHasher.compare(
      input.password,
      user?.passwordHash ?? null,
    );

    if (!user || !passwordMatches) {
      this.loginThrottle.recordFailure(input.email);
      throw new UnauthorizedError('Invalid email or password');
    }

    this.loginThrottle.reset(input.email);
    const token = this.tokens.sign({ sub: user.id, role: user.role });
    return { token, user: toPublicUser(user) };
  }
}
