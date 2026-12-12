import jwt from 'jsonwebtoken';
import request from 'supertest';

import { createTestApp, testJwt } from '../helpers/testApp';
import { prisma } from '../helpers/testDatabase';

const asha = { name: 'Asha', email: 'asha@example.com', password: 's3cret-pass' };

const register = (body: object) => request(createTestApp()).post('/api/auth/register').send(body);

describe('POST /api/auth/register', () => {
  it('creates the user and returns it with a token', async () => {
    const response = await register(asha);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: { id: expect.any(String), name: 'Asha', email: 'asha@example.com', role: 'USER' },
      token: expect.any(String),
    });
    expect(jwt.verify(response.body.token, testJwt.secret)).toMatchObject({
      sub: response.body.user.id,
      role: 'USER',
    });
  });

  it('stores a bcrypt hash and never returns it', async () => {
    const response = await register(asha);

    expect(response.status).toBe(201);
    const stored = await prisma.user.findUniqueOrThrow({ where: { email: asha.email } });
    expect(stored.passwordHash).toMatch(/^\$2b\$/);
    expect(response.text).not.toContain('passwordHash');
    expect(response.text).not.toContain(stored.passwordHash);
  });

  it('ignores a role in the body: the user is always USER', async () => {
    const response = await register({ ...asha, role: 'ADMIN' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('USER');
    const stored = await prisma.user.findUniqueOrThrow({ where: { email: asha.email } });
    expect(stored.role).toBe('USER');
  });

  it('answers 409 EMAIL_TAKEN for a registered email in another case', async () => {
    await register(asha);

    const response = await register({ ...asha, email: ' ASHA@Example.com ' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
    expect(await prisma.user.count()).toBe(1);
  });

  it('creates one user when the same email registers several times at once', async () => {
    const responses = await Promise.all([1, 2, 3, 4].map(() => register(asha)));

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409, 409, 409]);
    expect(await prisma.user.count()).toBe(1);
  });
});
