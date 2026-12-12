import { normaliseEmail } from '../../domain/email';
import { EmailTakenError } from '../../domain/emailTakenError';
import type { PasswordHasher } from '../../domain/passwordHasher';
import type { TokenService } from '../../domain/tokenService';
import type { PublicUser } from '../../domain/user';
import type { UserRepository } from '../../domain/userRepository';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type LoginInput = Pick<RegisterInput, 'email' | 'password'>;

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
    const normalisedEmail = normaliseEmail(email);
    if (await this.users.findByEmail(normalisedEmail)) {
      throw new EmailTakenError();
    }

    const passwordHash = await this.hasher.hash(password);
    const user = await this.users.create({
      name,
      email: normalisedEmail,
      passwordHash,
      role: 'USER',
    });

    return {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token: this.tokens.issue({ userId: user.id, role: user.role }),
    };
  }

  async login(_input: LoginInput): Promise<AuthResult> {
    throw new Error('Not implemented');
  }
}
