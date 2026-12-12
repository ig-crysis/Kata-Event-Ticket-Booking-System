import request from 'supertest';

import { createTestApp } from '../helpers/testApp';

describe('GET /api/health', () => {
  it('reports that the API is up', async () => {
    const response = await request(createTestApp()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
