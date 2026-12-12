import type { PasswordHasher } from '../../src/domain/passwordHasher';
import type { TokenClaims, TokenService } from '../../src/domain/tokenService';
import type { User } from '../../src/domain/user';
import type { NewUser, UserRepository } from '../../src/domain/userRepository';

export class InMemoryUserRepository implements UserRepository {
  readonly users: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async create(user: NewUser): Promise<User> {
    const created = { id: `user-${this.users.length + 1}`, ...user };
    this.users.push(created);
    return created;
  }
}

export class FakePasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    return `hashed(${password})`;
  }

  async matches(password: string, hash: string): Promise<boolean> {
    return hash === `hashed(${password})`;
  }
}

export class FakeTokenService implements TokenService {
  issue({ userId, role }: TokenClaims): string {
    return `token:${userId}:${role}`;
  }

  verify(): TokenClaims {
    throw new Error('Not used in these tests');
  }
}
