import request from 'supertest';

import { codesOf, readEvents, storeEvent } from '../helpers/eventListing';
import { createTestApp } from '../helpers/testApp';

describe('GET /api/events', () => {
  it('returns an empty list when there are no events', async () => {
    const response = await readEvents();

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('returns only events that start after now, soonest first', async () => {
    await storeEvent('LATER', { startsAt: '2030-03-01T00:00:00.000Z' });
    await storeEvent('JUST-STARTED', { startsAt: '2030-01-01T12:00:00.000Z' });
    await storeEvent('NEXT-MOMENT', { startsAt: '2030-01-01T12:00:00.001Z' });
    await storeEvent('LAST-YEAR', { startsAt: '2029-06-01T00:00:00.000Z' });
    await storeEvent('SOON', { startsAt: '2030-02-01T00:00:00.000Z' });

    const response = await readEvents();

    expect(response.status).toBe(200);
    expect(codesOf(response)).toEqual(['NEXT-MOMENT', 'SOON', 'LATER']);
  });

  it('returns complete events, sold-out ones included', async () => {
    await storeEvent('SOLD-OUT', { seatsAvailable: 0, price: '12.50' });

    const response = await readEvents();

    expect(response.body).toEqual([
      {
        id: expect.any(String),
        code: 'SOLD-OUT',
        name: 'Some Event',
        venue: 'Town Hall',
        category: 'OTHER',
        startsAt: '2030-06-01T19:00:00.000Z',
        price: 12.5,
        seatsAvailable: 0,
        description: null,
      },
    ]);
  });

  it('keeps a stable order for events that start at the same time', async () => {
    await storeEvent('CCC');
    await storeEvent('AAA');
    await storeEvent('BBB');

    expect(codesOf(await readEvents())).toEqual(['AAA', 'BBB', 'CCC']);
  });

  it('answers 401 when nobody is logged in', async () => {
    const response = await request(createTestApp()).get('/api/events');

    expect(response.status).toBe(401);
  });
});
