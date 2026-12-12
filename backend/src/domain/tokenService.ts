import type { Role } from './user';

export interface TokenClaims {
  userId: string;
  role: Role;
}

export interface TokenService {
  issue(claims: TokenClaims): string;
  /** Throws UnauthorizedError when the token is invalid or expired. */
  verify(token: string): TokenClaims;
}
