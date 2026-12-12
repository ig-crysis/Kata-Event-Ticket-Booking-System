import type { PrismaClient } from '@prisma/client';

import type { User } from '../../domain/user';
import type { NewUser, UserRepository } from '../../domain/userRepository';

export class PrismaUserRepository implements UserRepository {
  constructor(_prisma: PrismaClient) {}

  async findByEmail(_email: string): Promise<User | null> {
    throw new Error('Not implemented');
  }

  async create(_user: NewUser): Promise<User> {
    throw new Error('Not implemented');
  }
}
