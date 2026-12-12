import { randomUUID } from 'node:crypto';

import { callEvents, jazzNight } from '../helpers/eventApi';

describe('GET /api/events/:id', () => {
  it.each(['USER', 'ADMIN'] as const)('returns the event to a logged-in %s', async (role) => {
    const created = await callEvents('post', '', jazzNight);

    const response = await callEvents('get', `/${created.body.id}`, undefined, role);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...jazzNight, id: created.body.id });
  });

  it('answers 401 when nobody is logged in', async () => {
    const response = await callEvents('get', `/${randomUUID()}`, undefined, null);

    expect(response.status).toBe(401);
  });

  it('answers 404 for an unknown id', async () => {
    const response = await callEvents('get', `/${randomUUID()}`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Event not found' } });
  });

  it.each(['42', 'not-a-uuid', '%00'])('answers 400 for the malformed id %s', async (id) => {
    const response = await callEvents('get', `/${id}`);

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ field: 'id', message: 'Id is not valid' }],
    });
  });
});
