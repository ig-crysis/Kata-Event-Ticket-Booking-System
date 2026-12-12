import { randomUUID } from 'node:crypto';

import { callEvents, jazzNight } from '../helpers/eventApi';
import { invalidEventFields } from '../helpers/invalidEventFields';
import { prisma } from '../helpers/testDatabase';

describe('PUT /api/events/:id', () => {
  let id: string;

  beforeEach(async () => {
    id = (await callEvents('post', '', jazzNight)).body.id;
  });

  it.each([
    ['code', 'blues-1', 'BLUES-1'],
    ['name', ' Blues Night ', 'Blues Night'],
    ['venue', 'Riverside', 'Riverside'],
    ['category', 'OTHER', 'OTHER'],
    ['startsAt', '2099-07-01T18:00:00Z', '2099-07-01T18:00:00.000Z'],
    ['price', 0, 0],
    ['description', 'New text', 'New text'],
    ['description', null, null],
  ])('changes only %s when given %j', async (field, value, expected) => {
    const response = await callEvents('put', `/${id}`, { [field]: value });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...jazzNight, id, [field]: expected });
    const reloaded = await callEvents('get', `/${id}`);
    expect(reloaded.body).toEqual(response.body);
  });

  it('changes several fields at once, and nothing for an empty body', async () => {
    const changed = await callEvents('put', `/${id}`, { name: 'Blues', price: 12.34 });
    const unchanged = await callEvents('put', `/${id}`, {});

    expect(changed.body).toEqual({ ...jazzNight, id, name: 'Blues', price: 12.34 });
    expect(unchanged.status).toBe(200);
    expect(unchanged.body).toEqual(changed.body);
  });

  it('ignores an id in the body', async () => {
    const response = await callEvents('put', `/${id}`, { id: randomUUID(), price: 1 });

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(id);
  });

  it('answers 404 for an unknown id and 400 for a malformed one', async () => {
    const unknown = await callEvents('put', `/${randomUUID()}`, { price: 1 });
    const malformed = await callEvents('put', '/42', { price: 1 });

    expect(unknown.status).toBe(404);
    expect(malformed.status).toBe(400);
  });

  it.each([
    ['nobody is logged in', null, 401],
    ['a regular user is logged in', 'USER' as const, 403],
  ])('changes nothing when %s', async (_description, role, status) => {
    const response = await callEvents('put', `/${id}`, { price: 1 }, role);

    expect(response.status).toBe(status);
    const stored = await prisma.event.findUniqueOrThrow({ where: { id } });
    expect(stored.price.toNumber()).toBe(jazzNight.price);
  });

  it.each(invalidEventFields)('rejects %s', async (_description, field, value, message) => {
    const body = { [field]: value, expectedSeatsAvailable: jazzNight.seatsAvailable };
    const response = await callEvents('put', `/${id}`, body);

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Some fields are not valid',
      details: [{ field, message }],
    });
    const reloaded = await callEvents('get', `/${id}`);
    expect(reloaded.body).toEqual({ ...jazzNight, id });
  });

  it('answers 409 EVENT_CODE_TAKEN for the code of another event, in any case', async () => {
    const other = await callEvents('post', '', { ...jazzNight, code: 'BLUES-1' });

    const response = await callEvents('put', `/${other.body.id}`, { code: 'jazz-2099', price: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_TAKEN');
    const reloaded = await callEvents('get', `/${other.body.id}`);
    expect(reloaded.body).toEqual(other.body);
  });

  it('lets an event keep its own code', async () => {
    const response = await callEvents('put', `/${id}`, { code: 'jazz-2099', price: 1 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ code: 'JAZZ-2099', price: 1 });
  });
});
