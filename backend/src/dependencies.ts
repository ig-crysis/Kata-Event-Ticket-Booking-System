import type { PrismaClient } from '@prisma/client';

import type { Clock } from './domain/clock';
import type { TokenService } from './domain/tokenService';
import { BcryptPasswordHasher } from './lib/bcryptPasswordHasher';
import { JwtTokenService, type JwtOptions } from './lib/jwtTokenService';
import { AuthService } from './modules/auth/auth.service';
import { PrismaUserRepository } from './modules/auth/user.repository';
import { PrismaEventRepository } from './modules/events/event.repository';
import { EventService } from './modules/events/event.service';

export interface AppDependencies {
  authService: AuthService;
  eventService: EventService;
  tokenService: TokenService;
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
  const events = new PrismaEventRepository(options.prisma);
  const tokens = new JwtTokenService(options.jwt, options.clock);

  return {
    authService: new AuthService(users, hasher, tokens),
    eventService: new EventService(events, options.clock),
    tokenService: tokens,
  };
}
