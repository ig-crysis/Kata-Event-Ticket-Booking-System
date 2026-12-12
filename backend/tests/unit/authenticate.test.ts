import express from 'express';
import request from 'supertest';

import { JwtTokenService } from '../../src/lib/jwtTokenService';
import { authenticate, authenticatedUser } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { FixedClock } from '../helpers/fixedClock';

describe('authenticate', () => {
  const clock = new FixedClock();
  const tokens = new JwtTokenService({ secret: 'unit-test-secret', expiresIn: '1h' }, clock);
  const foreignTokens = new JwtTokenService({ secret: 'other-secret', expiresIn: '1h' }, clock);
  const claims = { userId: 'user-1', role: 'USER' as const };

  /** A test-only route that shows what the middleware put on the request. */
  const app = express();
  app.get('/whoami', authenticate(tokens), (req, res) => {
    res.json(req.user);
  });
  app.use(errorHandler);

  const whoami = (authorization?: string) => {
    const pending = request(app).get('/whoami');
    return authorization === undefined ? pending : pending.set('Authorization', authorization);
  };

  beforeEach(() => clock.set('2030-01-01T12:00:00.000Z'));

  it.each(['Bearer', 'bearer'])('sets req.user for a valid token (%s)', async (scheme) => {
    const response = await whoami(`${scheme} ${tokens.issue(claims)}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id: 'user-1', role: 'USER' });
  });

  it.each([
    ['no header', () => undefined],
    ['another scheme', () => `Basic ${tokens.issue(claims)}`],
    ['a token without a scheme', () => tokens.issue(claims)],
    ['a scheme without a token', () => 'Bearer'],
    ['an invalid signature', () => `Bearer ${foreignTokens.issue(claims)}`],
  ])('answers 401 for %s', async (_description, header) => {
    const response = await whoami(header());

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('answers 401 for an expired token', async () => {
    const token = tokens.issue(claims);
    clock.set('2030-01-01T13:00:01.000Z');

    const response = await whoami(`Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('answers 401, not 500, when a route needs the user but forgot to authenticate', async () => {
    const unprotected = express();
    unprotected.get('/me', (req, res) => {
      res.json(authenticatedUser(req));
    });
    unprotected.use(errorHandler);

    const response = await request(unprotected).get('/me');

    expect(response.status).toBe(401);
  });
});
