import type { PrismaClient } from '@prisma/client';

import type { Clock } from './domain/clock';
import { BcryptPasswordHasher } from './lib/bcryptPasswordHasher';
import { JwtTokenService, type JwtOptions } from './lib/jwtTokenService';
import { AuthService } from './modules/auth/auth.service';
import { PrismaUserRepository } from './modules/auth/user.repository';

export interface AppDependencies {
  authService: AuthService;
}

export interface DependencyOptions {
  prisma: PrismaClient;
  clock: Clock;
  jwt: JwtOptions;
  bcryptCost?: number;
}

/** The one place where interfaces are tied to their real implementations. */
export function createDependencies(options: DependencyOptions): AppDependencies {
  const users = new PrismaUserRepository(options.prisma);
  const hasher = new BcryptPasswordHasher(options.bcryptCost);
  const tokens = new JwtTokenService(options.jwt, options.clock);

  return { authService: new AuthService(users, hasher, tokens) };
}
