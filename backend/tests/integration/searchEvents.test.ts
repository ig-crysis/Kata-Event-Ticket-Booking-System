import request from 'supertest';

import { codesOf, readEvents, storeEvent } from '../helpers/eventListing';
import { createTestApp } from '../helpers/testApp';

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await storeEvent('JAZZ', {
      name: 'Summer Jazz Night',
      venue: 'Town Hall',
      category: 'CONCERT',
      startsAt: '2030-02-10T19:00:00.000Z',
      price: 500,
    });
    await storeEvent('ROCK', {
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'CONCERT',
      startsAt: '2030-03-10T19:00:00.000Z',
      price: 1500,
    });
    await storeEvent('CONF', {
      name: 'TypeScript Summit',
      venue: 'City Convention Centre',
      category: 'CONFERENCE',
      startsAt: '2030-04-10T09:00:00.000Z',
      price: 2500.5,
    });
    await storeEvent('FREE', {
      name: '100% Free_Run',
      venue: 'Riverside',
      category: 'SPORTS',
      startsAt: '2030-05-10T06:00:00.000Z',
      price: 0,
    });
    await storeEvent('PAST', {
      name: 'Past Jazz Night',
      venue: 'Town Hall',
      category: 'CONCERT',
      startsAt: '2029-12-01T19:00:00.000Z',
      price: 500,
    });
  });

  const search = (params: Record<string, string>) =>
    readEvents(`/search?${new URLSearchParams(params).toString()}`);

  it.each([
    ['q: part of the name in any case', { q: 'NIGHT' }, ['JAZZ', 'ROCK']],
    ['name: part of the name in any case', { name: 'summ' }, ['JAZZ', 'CONF']],
    ['q and name together', { q: 'night', name: 'rock' }, ['ROCK']],
    ['venue: part of the venue in any case', { venue: 'city' }, ['ROCK', 'CONF']],
    ['category', { category: 'CONFERENCE' }, ['CONF']],
    ['from, inclusive', { from: '2030-04-10T09:00:00Z' }, ['CONF', 'FREE']],
    ['to, inclusive', { to: '2030-03-10T19:00:00Z' }, ['JAZZ', 'ROCK']],
    ['from as a date: from the start of that day in UTC', { from: '2030-05-10' }, ['FREE']],
    ['to as a date: until the end of that day in UTC', { to: '2030-02-10' }, ['JAZZ']],
    ['minPrice, inclusive', { minPrice: '1500' }, ['ROCK', 'CONF']],
    ['maxPrice, inclusive', { maxPrice: '500' }, ['JAZZ', 'FREE']],
    ['maxPrice of 0: free events', { maxPrice: '0' }, ['FREE']],
    ['a price with decimals', { minPrice: '2500.50', maxPrice: '2500.5' }, ['CONF']],
  ])('filters by %s', async (_description, params, expected) => {
    const response = await search(params);

    expect(response.status).toBe(200);
    expect(codesOf(response)).toEqual(expected);
  });

  it.each([
    [{ category: 'CONCERT', minPrice: '100', maxPrice: '1000' }, ['JAZZ']],
    [{ category: 'CONCERT', from: '2030-03-01', to: '2030-03-31' }, ['ROCK']],
    [
      {
        q: 'night',
        venue: 'arena',
        category: 'CONCERT',
        from: '2030-03-01',
        to: '2030-03-31',
        minPrice: '1000',
        maxPrice: '2000',
      },
      ['ROCK'],
    ],
    [{ category: 'SPORTS', minPrice: '1' }, []],
  ])('combines filters with AND: %j', async (params, expected) => {
    const response = await search(params);

    expect(response.status).toBe(200);
    expect(codesOf(response)).toEqual(expected);
  });

  it.each([
    ['%', ['FREE']],
    ['_', ['FREE']],
    ['\\', []],
  ])('treats the SQL wildcard %s as ordinary text', async (q, expected) => {
    expect(codesOf(await search({ q }))).toEqual(expected);
  });

  it('never returns past events, even when the dates ask for them', async () => {
    const response = await search({ from: '2029-01-01', to: '2030-02-28' });

    expect(codesOf(response)).toEqual(['JAZZ']);
  });

  it.each(['', '?q=&venue=%20&category=&from=&to=&minPrice=&maxPrice='])(
    'gives the same result as the list when no filter is filled in (%s)',
    async (query) => {
      const response = await readEvents(`/search${query}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(4);
      expect(response.body).toEqual((await readEvents()).body);
    },
  );

  it('answers 401 when nobody is logged in', async () => {
    const response = await request(createTestApp()).get('/api/events/search');

    expect(response.status).toBe(401);
  });
});
