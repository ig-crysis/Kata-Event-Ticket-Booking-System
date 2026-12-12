import express from 'express';
import request from 'supertest';

import type { Role } from '../../src/domain/user';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireAdmin } from '../../src/middleware/requireAdmin';

/** A tiny app where the given user is already authenticated. */
function adminAreaFor(role?: Role) {
  const app = express();
  app.use((req, _res, next) => {
    if (role) req.user = { id: 'user-1', role };
    next();
  });
  app.get('/admin', requireAdmin, (_req, res) => {
    res.json({ welcome: true });
  });
  app.use(errorHandler);
  return app;
}

describe('requireAdmin', () => {
  it('lets an admin through', async () => {
    const response = await request(adminAreaFor('ADMIN')).get('/admin');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ welcome: true });
  });

  it('answers 403 FORBIDDEN for a regular user', async () => {
    const response = await request(adminAreaFor('USER')).get('/admin');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('answers 403 when no user is on the request', async () => {
    const response = await request(adminAreaFor()).get('/admin');

    expect(response.status).toBe(403);
  });
});
