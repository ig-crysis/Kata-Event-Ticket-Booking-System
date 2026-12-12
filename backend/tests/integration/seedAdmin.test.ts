import request from 'supertest';

import { BcryptPasswordHasher } from '../../src/lib/bcryptPasswordHasher';
import { seedAdmin } from '../../src/modules/auth/seedAdmin';
import { PrismaUserRepository } from '../../src/modules/auth/user.repository';
import { createTestApp } from '../helpers/testApp';
import { prisma } from '../helpers/testDatabase';

const admin = { name: 'Admin', email: 'admin@example.com', password: 'admin-pass' };

describe('admin seed', () => {
  it('can run twice and leaves one admin who can log in', async () => {
    const seed = () =>
      seedAdmin(admin, new PrismaUserRepository(prisma), new BcryptPasswordHasher(4));

    await seed();
    await seed();

    expect(await prisma.user.count()).toBe(1);
    const response = await request(createTestApp()).post('/api/auth/login').send(admin);
    expect(response.status).toBe(200);
    expect(response.body.user.role).toBe('ADMIN');
  });
});
