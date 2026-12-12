import request from 'supertest';

import { createTestApp } from '../helpers/testApp';
import { prisma } from '../helpers/testDatabase';

const valid = { name: 'Asha', email: 'asha@example.com', password: 's3cret-pass' };

const register = (body: object) => request(createTestApp()).post('/api/auth/register').send(body);

describe('POST /api/auth/register validation', () => {
  it.each([
    ['a missing name', { ...valid, name: undefined }, 'name', 'Name is required'],
    ['a blank name', { ...valid, name: '   ' }, 'name', 'Name is required'],
    ['a name that is not text', { ...valid, name: 42 }, 'name', 'Name is required'],
    ['a name over 100 characters', { ...valid, name: 'a'.repeat(101) }, 'name', 'Name is too long'],
    [
      // PostgreSQL cannot store this character in text.
      'a name with a null character',
      { ...valid, name: 'As\u0000ha' },
      'name',
      'Name contains an invalid character',
    ],
    [
      'a name with half an emoji',
      { ...valid, name: 'Asha \ud83c' },
      'name',
      'Name contains an invalid character',
    ],
    ['a missing email', { ...valid, email: undefined }, 'email', 'Email is required'],
    ['an invalid email', { ...valid, email: 'asha@' }, 'email', 'Email is not valid'],
    ['a missing password', { ...valid, password: undefined }, 'password', 'Password is required'],
    [
      'a password of 7 characters',
      { ...valid, password: '1234567' },
      'password',
      'Password must have at least 8 characters',
    ],
    [
      // bcrypt ignores everything after byte 72, so a longer password would be weaker than it looks.
      'a password over 72 bytes',
      { ...valid, password: 'é'.repeat(37) },
      'password',
      'Password is too long',
    ],
  ])('rejects %s', async (_description, body, field, message) => {
    const response = await register(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Some fields are not valid',
      details: [{ field, message }],
    });
    expect(await prisma.user.count()).toBe(0);
  });

  it('reports every invalid field at once', async () => {
    const response = await register({});

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((detail: { field: string }) => detail.field)).toEqual([
      'name',
      'email',
      'password',
    ]);
  });

  it('rejects a request without a body', async () => {
    const response = await request(createTestApp()).post('/api/auth/register');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('accepts a password of exactly 8 characters and stores the trimmed name', async () => {
    const response = await register({ ...valid, name: '  Asha  ', password: '12345678' });

    expect(response.status).toBe(201);
    expect(response.body.user.name).toBe('Asha');
  });
});
