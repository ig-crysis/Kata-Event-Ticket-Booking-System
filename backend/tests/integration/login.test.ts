import jwt from 'jsonwebtoken';
import request from 'supertest';

import { createTestApp, testJwt } from '../helpers/testApp';

const asha = { name: 'Asha', email: 'asha@example.com', password: 's3cret-pass' };

describe('POST /api/auth/login', () => {
  const app = createTestApp();
  const login = (body: object) => request(app).post('/api/auth/login').send(body);

  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(asha);
  });

  it('returns the user and a token with the user id and role', async () => {
    const response = await login({ email: 'Asha@Example.com', password: asha.password });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: { id: expect.any(String), name: 'Asha', email: 'asha@example.com', role: 'USER' },
      token: expect.any(String),
    });
    expect(jwt.verify(response.body.token, testJwt.secret)).toMatchObject({
      sub: response.body.user.id,
      role: 'USER',
    });
  });

  it('gives an identical 401 for a wrong password and an unknown email', async () => {
    const wrongPassword = await login({ email: asha.email, password: 'wrong-pass' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: asha.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
    });
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it.each([
    ['email', { password: asha.password }, 'Email is required'],
    ['email', { email: '  ', password: asha.password }, 'Email is required'],
    ['password', { email: asha.email }, 'Password is required'],
    ['password', { email: asha.email, password: '' }, 'Password is required'],
  ])('answers 400 when %s is missing: %j', async (field, body, message) => {
    const response = await login(body);

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ field, message }],
    });
  });

  it.each([
    ['a null character', 'asha\u0000@example.com'],
    ['half an emoji', 'asha\ud83c@example.com'],
  ])('answers 400 for an email with %s', async (_description, email) => {
    const response = await login({ email, password: asha.password });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ field: 'email', message: 'Email contains an invalid character' }],
    });
  });
});
