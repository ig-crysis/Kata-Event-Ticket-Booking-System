import { normaliseEmail } from '../../domain/email';
import { EmailTakenError } from '../../domain/emailTakenError';
import type { PasswordHasher } from '../../domain/passwordHasher';
import type { TokenService } from '../../domain/tokenService';
import type { PublicUser, User } from '../../domain/user';
import type { UserRepository } from '../../domain/userRepository';
import { UnauthorizedError } from '../../errors/AppError';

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
  private decoyHash?: Promise<string>;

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

    return this.toAuthResult(user);
  }

  async login({ email, password }: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(normaliseEmail(email));
    // Compare against a decoy for unknown emails, so both failures take equally long.
    const hash = user?.passwordHash ?? (await this.getDecoyHash());
    const passwordMatches = await this.hasher.matches(password, hash);

    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password', { code: 'INVALID_CREDENTIALS' });
    }

    return this.toAuthResult(user);
  }

  private toAuthResult({ id, name, email, role }: User): AuthResult {
    return { user: { id, name, email, role }, token: this.tokens.issue({ userId: id, role }) };
  }

  private getDecoyHash(): Promise<string> {
    this.decoyHash ??= this.hasher.hash('decoy-password');
    return this.decoyHash;
  }
}
