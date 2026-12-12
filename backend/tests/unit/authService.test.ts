import { AuthService } from '../../src/modules/auth/auth.service';
import { FakePasswordHasher, FakeTokenService, InMemoryUserRepository } from '../helpers/authFakes';

const asha = { name: 'Asha', email: 'asha@example.com', password: 's3cret-pass' };

describe('AuthService', () => {
  let users: InMemoryUserRepository;
  let auth: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    auth = new AuthService(users, new FakePasswordHasher(), new FakeTokenService());
  });

  describe('register', () => {
    it('returns the new user with a token, without the password hash', async () => {
      await expect(auth.register(asha)).resolves.toEqual({
        user: { id: 'user-1', name: 'Asha', email: 'asha@example.com', role: 'USER' },
        token: 'token:user-1:USER',
      });
    });

    it('stores the hashed password, never the plain one', async () => {
      await auth.register(asha);

      expect(users.users[0]?.passwordHash).toBe('hashed(s3cret-pass)');
    });

    it('trims and lowercases the email', async () => {
      const { user } = await auth.register({ ...asha, email: '  Asha@Example.COM ' });

      expect(user.email).toBe('asha@example.com');
    });

    it('rejects an email that is already registered, whatever its case', async () => {
      await auth.register(asha);

      await expect(auth.register({ ...asha, email: 'ASHA@example.com' })).rejects.toMatchObject({
        statusCode: 409,
        code: 'EMAIL_TAKEN',
      });
      expect(users.users).toHaveLength(1);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await auth.register(asha);
    });

    it('returns the user and a token for the right password, whatever the email case', async () => {
      await expect(
        auth.login({ email: ' ASHA@example.com', password: asha.password }),
      ).resolves.toEqual({
        user: { id: 'user-1', name: 'Asha', email: 'asha@example.com', role: 'USER' },
        token: 'token:user-1:USER',
      });
    });

    it.each([
      ['a wrong password', { email: asha.email, password: 'wrong-pass' }],
      ['an unknown email', { email: 'nobody@example.com', password: asha.password }],
    ])('answers %s with the same 401', async (_description, credentials) => {
      await expect(auth.login(credentials)).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    });

    it('checks a password for an unknown email too, so response time reveals nothing', async () => {
      const matches = jest.spyOn(FakePasswordHasher.prototype, 'matches');

      await expect(
        auth.login({ email: 'nobody@example.com', password: 'x' }),
      ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });

      expect(matches).toHaveBeenCalledTimes(1);
      matches.mockRestore();
    });
  });
});
