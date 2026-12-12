import request from 'supertest';

import { createTestApp } from '../helpers/testApp';

describe('unknown routes', () => {
  it('answers 404 with the standard error JSON', async () => {
    const response = await request(createTestApp()).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found: GET /api/does-not-exist' },
    });
  });

  it('answers 404 for a known path with an unsupported method', async () => {
    const response = await request(createTestApp()).delete('/api/health');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found: DELETE /api/health' },
    });
  });
});
