import request from 'supertest';

import { callEvents, jazzNight } from '../helpers/eventApi';
import { createTestApp } from '../helpers/testApp';

describe('requests that cannot be read', () => {
  const login = () => request(createTestApp()).post('/api/auth/login');

  it('answers 413 PAYLOAD_TOO_LARGE for a body over the size limit', async () => {
    const response = await login().send({
      email: 'asha@example.com',
      password: 'x'.repeat(200_000),
    });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' },
    });
  });

  it('limits a body to 20 kB, which leaves room for the longest valid event', async () => {
    const tooLarge = await callEvents('post', '', { ...jazzNight, extra: 'x'.repeat(20_500) });
    const longest = await callEvents('post', '', {
      ...jazzNight,
      name: '音'.repeat(200),
      venue: '音'.repeat(200),
      description: '音'.repeat(2000),
    });

    expect(tooLarge.status).toBe(413);
    expect(longest.status).toBe(201);
  });

  it('answers 415 UNSUPPORTED_MEDIA_TYPE for an unknown charset', async () => {
    const response = await login().set('Content-Type', 'application/json; charset=foo').send('{}');

    expect(response.status).toBe(415);
    expect(response.body).toEqual({
      error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Request body encoding is not supported' },
    });
  });
});
