import type { PasswordHasher } from '../../domain/passwordHasher';
import type { TokenService } from '../../domain/tokenService';
import type { PublicUser } from '../../domain/user';
import type { UserRepository } from '../../domain/userRepository';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(_users: UserRepository, _hasher: PasswordHasher, _tokens: TokenService) {}

  async register(_input: RegisterInput): Promise<AuthResult> {
    throw new Error('Not implemented');
  }
}
