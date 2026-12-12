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
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register({ name, email, password }: RegisterInput): Promise<AuthResult> {
    const passwordHash = await this.hasher.hash(password);
    const user = await this.users.create({ name, email, passwordHash, role: 'USER' });

    return {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token: this.tokens.issue({ userId: user.id, role: user.role }),
    };
  }
}
