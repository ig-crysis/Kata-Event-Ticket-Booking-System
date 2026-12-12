import type { Express } from 'express';
import request from 'supertest';

import { createTestApp } from '../helpers/testApp';

describe('rate limit on /api/auth', () => {
  const logIn = (app: Express, forwardedFor?: string) => {
    const call = request(app).post('/api/auth/login');
    if (forwardedFor) call.set('X-Forwarded-For', forwardedFor);
    return call.send({ email: 'asha@example.com', password: 'wrong-password' });
  };

  it('answers 429 once the limit is reached, and says when to try again', async () => {
    const app = createTestApp(undefined, { authRateLimit: 2 });
    expect((await logIn(app)).status).toBe(401);
    expect((await logIn(app)).status).toBe(401);

    const response = await logIn(app).set('Origin', 'http://localhost:5173');

    expect(response.status).toBe(429);
    expect(response.body).toEqual({
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many attempts, please try again in 15 minutes',
      },
    });
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(14 * 60);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('counts login, registration and unreadable requests together', async () => {
    const app = createTestApp(undefined, { authRateLimit: 2 });
    await request(app).post('/api/auth/register').send({});
    await request(app).post('/api/auth/login').type('json').send('{broken');

    expect((await logIn(app)).status).toBe(429);
  });

  it('does not limit the rest of the API', async () => {
    const app = createTestApp(undefined, { authRateLimit: 1 });
    await logIn(app);
    await logIn(app);

    expect((await request(app).get('/api/health')).status).toBe(200);
    expect((await request(app).get('/api/events')).status).toBe(401);
  });

  it('counts each client behind a trusted proxy separately', async () => {
    const app = createTestApp(undefined, { authRateLimit: 1, trustedProxies: 1 });
    await logIn(app, '203.0.113.1');

    expect((await logIn(app, '203.0.113.1')).status).toBe(429);
    expect((await logIn(app, '203.0.113.2')).status).toBe(401);
  });

  it('cannot be avoided with a made-up address', async () => {
    const direct = createTestApp(undefined, { authRateLimit: 1 });
    await logIn(direct, '203.0.113.1');
    expect((await logIn(direct, '203.0.113.2')).status).toBe(429);

    // The proxy adds the real address at the end of what the client sent.
    const proxied = createTestApp(undefined, { authRateLimit: 1, trustedProxies: 1 });
    await logIn(proxied, '198.51.100.1, 203.0.113.1');
    expect((await logIn(proxied, '198.51.100.2, 203.0.113.1')).status).toBe(429);
  });
});
