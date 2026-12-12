import { Prisma, type PrismaClient } from '@prisma/client';

import type { User } from '../../domain/user';
import type { NewUser, UserRepository } from '../../domain/userRepository';
import { ConflictError } from '../../errors/AppError';

const UNIQUE_VIOLATION = 'P2002';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async create(user: NewUser): Promise<User> {
    try {
      return await this.prisma.user.create({ data: user });
    } catch (error) {
      // Two simultaneous registrations can both pass the service's check; the database decides.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION
      ) {
        throw new ConflictError('This email is already registered', { code: 'EMAIL_TAKEN' });
      }
      throw error;
    }
  }
}
