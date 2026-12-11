import { AuthService } from '../../src/auth/auth.service';
import { PasswordHasher } from '../../src/auth/password.hasher';
import { TokenService } from '../../src/auth/token.service';
import { UserRepository } from '../../src/auth/user.repository';

/**
 * Unit tests for AuthService using simple fakes instead of the database,
 * bcrypt or JWT, so we can check exactly what the service does.
 */
describe('AuthService.login', () => {
  const noUsers: UserRepository = {
    create: jest.fn(),
    findByEmail: jest.fn().mockResolvedValue(null),
  };
  const tokens: TokenService = { sign: jest.fn().mockReturnValue('token'), verify: jest.fn() };

  it('still runs a password check when the email is unknown, so response time does not reveal who has an account', async () => {
    const hasher: PasswordHasher = {
      hash: jest.fn(),
      compare: jest.fn().mockResolvedValue(false),
    };
    const service = new AuthService(noUsers, hasher, tokens);

    await expect(
      service.login({ email: 'nobody@example.com', password: 'secret123' }),
    ).rejects.toThrow('Invalid email or password');

    expect(hasher.compare).toHaveBeenCalledWith('secret123', null);
  });
});
