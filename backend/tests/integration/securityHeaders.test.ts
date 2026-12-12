import request from 'supertest';

import { createTestApp } from '../helpers/testApp';

describe('security headers', () => {
  it.each(['/api/health', '/api/events', '/no-such-page'])('are set on %s', async (path) => {
    const { headers } = await request(createTestApp()).get(path);

    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['content-security-policy']).toContain("default-src 'self'");
  });

  it('do not reveal the framework', async () => {
    const { headers } = await request(createTestApp()).get('/api/health');

    expect(headers).not.toHaveProperty('x-powered-by');
  });
});

describe('CORS', () => {
  const allowed = ['http://localhost:5173', 'https://tickets.example.com'];

  it.each(allowed)('lets %s read responses, errors included', async (origin) => {
    const ok = await request(createTestApp()).get('/api/health').set('Origin', origin);
    const refused = await request(createTestApp()).get('/api/events').set('Origin', origin);

    expect(ok.headers['access-control-allow-origin']).toBe(origin);
    expect(refused.status).toBe(401);
    expect(refused.headers['access-control-allow-origin']).toBe(origin);
  });

  it.each(['https://evil.example', 'http://localhost:5174', 'null'])(
    'does not let %s read responses',
    async (origin) => {
      const response = await request(createTestApp()).get('/api/health').set('Origin', origin);

      expect(response.headers).not.toHaveProperty('access-control-allow-origin');
    },
  );

  it('answers the browser check before a request with a token and a JSON body', async () => {
    const response = await request(createTestApp())
      .options('/api/events')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'PUT')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(response.headers['access-control-allow-methods']).toContain('PUT');
    expect(response.headers['access-control-allow-headers']).toBe('authorization,content-type');
  });
});
