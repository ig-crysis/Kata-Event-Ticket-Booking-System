import type { PasswordHasher } from '../src/domain/passwordHasher';
import type { UserRepository } from '../src/domain/userRepository';
import type { SeedResult } from '../src/modules/auth/seedAdmin';

/** Anyone may use this account to try the site, so its password is public on purpose. */
export const DEMO_USER = {
  name: 'Demo User',
  email: 'demo@example.com',
  password: 'demo-password',
};

/** Creates a regular user. Safe to run again: an existing account is left untouched. */
export async function seedDemoUser(
  users: UserRepository,
  hasher: PasswordHasher,
): Promise<SeedResult> {
  const { name, email, password } = DEMO_USER;
  if (await users.findByEmail(email)) return 'already exists';

  await users.create({ name, email, passwordHash: await hasher.hash(password), role: 'USER' });
  return 'created';
}
