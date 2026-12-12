import request from 'supertest';

import { createTestApp } from '../helpers/testApp';

describe('request logging', () => {
  let lines: string[];

  beforeEach(() => {
    lines = [];
    jest.spyOn(console, 'log').mockImplementation((line: string) => void lines.push(line));
  });

  afterEach(() => jest.restoreAllMocks());

  it('writes one line with method, path, status and duration', async () => {
    const app = createTestApp(undefined, { logRequests: true });

    await request(app).get('/api/events/search?q=jazz');
    await request(app).get('/no-such-page');

    expect(lines).toEqual([
      expect.stringMatching(/^GET \/api\/events\/search\?q=jazz 401 \d+(\.\d+)? ms$/),
      expect.stringMatching(/^GET \/no-such-page 404 \d+(\.\d+)? ms$/),
    ]);
  });

  it('also logs requests that are refused early', async () => {
    const app = createTestApp(undefined, { logRequests: true, authRateLimit: 1 });

    await request(app).post('/api/auth/login').type('json').send('{broken');
    await request(app).post('/api/auth/login').send({});

    expect(lines.map((line) => line.split(' ')[2])).toEqual(['400', '429']);
  });

  it('never logs passwords, emails or tokens', async () => {
    const app = createTestApp(undefined, { logRequests: true });

    await request(app)
      .post('/api/auth/login')
      .set('Authorization', 'Bearer secret-token')
      .send({ email: 'asha@example.com', password: 'secret-password' });

    expect(lines).toHaveLength(1);
    expect(lines.join()).not.toMatch(/secret|asha/);
  });

  it('skips health checks, which hosting platforms send all the time', async () => {
    await request(createTestApp(undefined, { logRequests: true })).get('/api/health');

    expect(lines).toEqual([]);
  });

  it('is silent when it is turned off', async () => {
    await request(createTestApp(undefined, { logRequests: false })).get('/no-such-page');

    expect(lines).toEqual([]);
  });
});
