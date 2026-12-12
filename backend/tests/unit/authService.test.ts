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
});
