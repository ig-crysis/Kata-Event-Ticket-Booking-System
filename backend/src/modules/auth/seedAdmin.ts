import { normaliseEmail } from '../../domain/email';
import type { PasswordHasher } from '../../domain/passwordHasher';
import type { UserRepository } from '../../domain/userRepository';
import type { RegisterInput } from './auth.service';

export type SeedResult = 'created' | 'already exists';

/** The only way to get an admin. Safe to run again: an existing admin is left untouched. */
export async function seedAdmin(
  admin: RegisterInput,
  users: UserRepository,
  hasher: PasswordHasher,
): Promise<SeedResult> {
  const email = normaliseEmail(admin.email);
  const existing = await users.findByEmail(email);

  if (existing?.role === 'ADMIN') return 'already exists';
  if (existing) throw new Error(`${email} already belongs to a regular user`);

  const passwordHash = await hasher.hash(admin.password);
  await users.create({ name: admin.name, email, passwordHash, role: 'ADMIN' });
  return 'created';
}
