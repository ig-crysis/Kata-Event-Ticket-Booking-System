import type { PrismaClient } from '@prisma/client';

import type { User } from '../../domain/user';
import type { NewUser, UserRepository } from '../../domain/userRepository';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  create(user: NewUser): Promise<User> {
    return this.prisma.user.create({ data: user });
  }
}
