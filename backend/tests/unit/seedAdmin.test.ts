import { seedAdmin } from '../../src/modules/auth/seedAdmin';
import { FakePasswordHasher, InMemoryUserRepository } from '../helpers/authFakes';

const admin = { name: 'Admin', email: 'Admin@Example.com', password: 'admin-pass' };

describe('seedAdmin', () => {
  const hasher = new FakePasswordHasher();
  let users: InMemoryUserRepository;

  beforeEach(() => {
    users = new InMemoryUserRepository();
  });

  it('creates an admin with a lowercased email and a hashed password', async () => {
    await expect(seedAdmin(admin, users, hasher)).resolves.toBe('created');

    expect(users.users).toEqual([
      {
        id: 'user-1',
        name: 'Admin',
        email: 'admin@example.com',
        passwordHash: 'hashed(admin-pass)',
        role: 'ADMIN',
      },
    ]);
  });

  it('does not add a second admin when it runs again', async () => {
    await seedAdmin(admin, users, hasher);

    await expect(seedAdmin(admin, users, hasher)).resolves.toBe('already exists');
    expect(users.users).toHaveLength(1);
  });

  it('refuses to promote a regular user who registered the admin email first', async () => {
    await users.create({ ...admin, email: 'admin@example.com', passwordHash: 'x', role: 'USER' });

    await expect(seedAdmin(admin, users, hasher)).rejects.toThrow(
      'admin@example.com already belongs to a regular user',
    );
    expect(users.users[0]?.role).toBe('USER');
  });
});
