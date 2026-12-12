import request from 'supertest';

import { createTestApp } from '../helpers/testApp';

describe('malformed JSON body', () => {
  it('answers 400 INVALID_JSON with the standard error JSON', async () => {
    const response = await request(createTestApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{ "email": "asha@example.com", ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' },
    });
  });

  it('lets a well-formed body through to routing', async () => {
    const response = await request(createTestApp()).post('/api/health').send({ any: 'thing' });

    expect(response.status).toBe(404);
  });
});
