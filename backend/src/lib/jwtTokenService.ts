import jwt, { type SignOptions } from 'jsonwebtoken';
import { z } from 'zod';

import type { Clock } from '../domain/clock';
import type { TokenClaims, TokenService } from '../domain/tokenService';
import { UnauthorizedError } from '../errors/AppError';

export interface JwtOptions {
  secret: string;
  /** Lifetime such as "1h" or "15m". */
  expiresIn: string;
}

const payloadSchema = z.object({ sub: z.string(), role: z.enum(['USER', 'ADMIN']) });

export class JwtTokenService implements TokenService {
  constructor(
    private readonly options: JwtOptions,
    private readonly clock: Clock,
  ) {}

  issue({ userId, role }: TokenClaims): string {
    return jwt.sign({ role, iat: this.nowInSeconds() }, this.options.secret, {
      algorithm: 'HS256',
      subject: userId,
      expiresIn: this.options.expiresIn as SignOptions['expiresIn'],
    });
  }

  verify(token: string): TokenClaims {
    try {
      const payload = payloadSchema.parse(
        jwt.verify(token, this.options.secret, {
          algorithms: ['HS256'],
          clockTimestamp: this.nowInSeconds(),
        }),
      );
      return { userId: payload.sub, role: payload.role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  private nowInSeconds(): number {
    return Math.floor(this.clock.now().getTime() / 1000);
  }
}
