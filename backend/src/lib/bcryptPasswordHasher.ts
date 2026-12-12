import type { PasswordHasher } from '../domain/passwordHasher';

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(_cost = 12) {}

  async hash(_password: string): Promise<string> {
    throw new Error('Not implemented');
  }

  async matches(_password: string, _hash: string): Promise<boolean> {
    throw new Error('Not implemented');
  }
}
