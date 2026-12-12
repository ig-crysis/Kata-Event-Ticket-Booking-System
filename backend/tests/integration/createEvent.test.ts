import { callEvents, jazzNight } from '../helpers/eventApi';
import { prisma } from '../helpers/testDatabase';

describe('POST /api/events', () => {
  it('lets an admin create an event and stores its code in uppercase', async () => {
    const response = await callEvents('post', '', { ...jazzNight, code: 'jazz-2099' });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({ ...jazzNight, id: expect.any(String), code: 'JAZZ-2099' });

    const stored = await prisma.event.findUniqueOrThrow({ where: { id: response.body.id } });
    expect(stored.code).toBe('JAZZ-2099');
    expect(stored.price.toFixed(2)).toBe('499.50');
    expect(stored.startsAt.toISOString()).toBe(jazzNight.startsAt);
  });

  it('returns null for a description that was not given', async () => {
    const response = await callEvents('post', '', { ...jazzNight, description: undefined });

    expect(response.status).toBe(201);
    expect(response.body.description).toBeNull();
  });

  it.each([
    ['nobody is logged in', null, 401, 'UNAUTHORIZED'],
    ['a regular user is logged in', 'USER' as const, 403, 'FORBIDDEN'],
  ])('creates nothing when %s', async (_description, role, status, code) => {
    const response = await callEvents('post', '', jazzNight, role);

    expect(response.status).toBe(status);
    expect(response.body.error.code).toBe(code);
    expect(await prisma.event.count()).toBe(0);
  });
});
