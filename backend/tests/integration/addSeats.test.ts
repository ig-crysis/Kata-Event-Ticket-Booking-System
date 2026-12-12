import { randomUUID } from 'node:crypto';

import { logInAs, seatsOf } from '../helpers/bookingApi';
import { callEvents, jazzNight } from '../helpers/eventApi';
import { storeEvent } from '../helpers/eventListing';

const SEATS_RULE = 'Seats must be a whole number of 1 or more';

describe('POST /api/events/:id/add-seats', () => {
  let id: string;

  beforeEach(async () => {
    id = (await callEvents('post', '', jazzNight)).body.id;
  });

  it('adds the seats and returns the updated event', async () => {
    const response = await callEvents('post', `/${id}/add-seats`, { seats: 30 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...jazzNight, id, seatsAvailable: 150 });
    expect(await seatsOf(id)).toBe(150);
  });

  it('makes a sold-out event bookable again', async () => {
    const event = await storeEvent('FULL', { seatsAvailable: 0 });
    const asha = await logInAs('Asha');

    await callEvents('post', `/${event.id}/add-seats`, { seats: 1 });

    expect((await asha.book(event.id, 1)).status).toBe(201);
  });

  it.each<[string, object | undefined, string]>([
    ['no body', undefined, SEATS_RULE],
    ['missing seats', {}, SEATS_RULE],
    ['null', { seats: null }, SEATS_RULE],
    ['zero', { seats: 0 }, SEATS_RULE],
    ['a negative number', { seats: -5 }, SEATS_RULE],
    ['a decimal', { seats: 1.5 }, SEATS_RULE],
    ['a string', { seats: '5' }, SEATS_RULE],
    ['more than the database can count', { seats: 2_147_483_648 }, 'Too many seats'],
  ])('answers 400 for %s', async (_description, body, message) => {
    const response = await callEvents('post', `/${id}/add-seats`, body);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([{ field: 'seats', message }]);
    expect(await seatsOf(id)).toBe(120);
  });

  it('answers 409 when the new total would not fit', async () => {
    const tooMany = await callEvents('post', `/${id}/add-seats`, { seats: 2_147_483_647 - 119 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error).toEqual({
      code: 'TOO_MANY_SEATS',
      message: 'An event can have at most 2147483647 available seats',
    });
    expect(await seatsOf(id)).toBe(120);

    const exactFit = await callEvents('post', `/${id}/add-seats`, { seats: 2_147_483_647 - 120 });
    expect(exactFit.status).toBe(200);
  });

  it('answers 404 for an unknown event and 400 for a malformed id', async () => {
    const unknown = await callEvents('post', `/${randomUUID()}/add-seats`, { seats: 1 });
    const malformed = await callEvents('post', '/42/add-seats', { seats: 1 });

    expect(unknown.status).toBe(404);
    expect(malformed.status).toBe(400);
  });

  it.each([
    ['nobody is logged in', null, 401],
    ['a regular user is logged in', 'USER' as const, 403],
  ])('adds nothing when %s', async (_description, role, status) => {
    const response = await callEvents('post', `/${id}/add-seats`, { seats: 5 }, role);

    expect(response.status).toBe(status);
    expect(await seatsOf(id)).toBe(120);
  });

  it('counts correctly while users are booking', async () => {
    const event = await storeEvent('BUSY', { seatsAvailable: 10 });
    const asha = await logInAs('Asha');

    await Promise.all(
      Array.from({ length: 10 }, () => [
        asha.book(event.id, 1),
        callEvents('post', `/${event.id}/add-seats`, { seats: 2 }),
      ]).flat(),
    );

    expect(await seatsOf(event.id)).toBe(20);
  });
});
