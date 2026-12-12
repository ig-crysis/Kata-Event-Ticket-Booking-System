import type { PasswordHasher } from '../../domain/passwordHasher';
import type { UserRepository } from '../../domain/userRepository';
import type { RegisterInput } from './auth.service';

export type SeedResult = 'created' | 'already exists';

export async function seedAdmin(
  _admin: RegisterInput,
  _users: UserRepository,
  _hasher: PasswordHasher,
): Promise<SeedResult> {
  throw new Error('Not implemented');
}
