import type { Clock } from '../domain/clock';
import type { TokenClaims, TokenService } from '../domain/tokenService';

export interface JwtOptions {
  secret: string;
  /** Lifetime such as "1h" or "15m". */
  expiresIn: string;
}

export class JwtTokenService implements TokenService {
  constructor(_options: JwtOptions, _clock: Clock) {}

  issue(_claims: TokenClaims): string {
    throw new Error('Not implemented');
  }

  verify(_token: string): TokenClaims {
    throw new Error('Not implemented');
  }
}
