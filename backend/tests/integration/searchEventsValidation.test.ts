import { readEvents } from '../helpers/eventListing';

const CATEGORY_RULE = 'Category must be one of CONCERT, CONFERENCE, SPORTS, THEATRE, OTHER';

const search = (params: Record<string, string>) =>
  readEvents(`/search?${new URLSearchParams(params).toString()}`);

const dateRule = (label: string) =>
  `${label} must be a date (2030-01-31) or an ISO 8601 date and time`;

describe('GET /api/events/search validation', () => {
  it.each([
    ['an unknown category', { category: 'CIRCUS' }, 'category', CATEGORY_RULE],
    ['a category in lowercase', { category: 'concert' }, 'category', CATEGORY_RULE],
    [
      'a minPrice that is not a number',
      { minPrice: 'cheap' },
      'minPrice',
      'Min price must be a number of 0 or more',
    ],
    [
      'a negative maxPrice',
      { maxPrice: '-1' },
      'maxPrice',
      'Max price must be a number of 0 or more',
    ],
    [
      'a price in another notation',
      { maxPrice: '0x10' },
      'maxPrice',
      'Max price must be a number of 0 or more',
    ],
    [
      'a price with hundreds of digits',
      { minPrice: '9'.repeat(400) },
      'minPrice',
      'Min price is too high',
    ],
    ['a from that is not a date', { from: 'tomorrow' }, 'from', dateRule('From')],
    ['a from on a day that does not exist', { from: '2030-02-30' }, 'from', dateRule('From')],
    ['a to without a time zone', { to: '2030-02-10T10:00:00' }, 'to', dateRule('To')],
    [
      'a to after the year 9999 in UTC',
      { to: '9999-12-31T23:59:59-23:59' },
      'to',
      'To is too far in the future',
    ],
    [
      'a from before the year 0 in UTC',
      { from: '0000-01-01T00:00:00+23:59' },
      'from',
      'From is too far in the past',
    ],
    [
      'a minPrice above maxPrice',
      { minPrice: '500.01', maxPrice: '500' },
      'minPrice',
      'Min price must not be higher than max price',
    ],
    [
      'a from after to',
      { from: '2030-03-02', to: '2030-03-01' },
      'from',
      'From must not be later than to',
    ],
    ['a q over 200 characters', { q: 'a'.repeat(201) }, 'q', 'Search text is too long'],
    [
      'a q with a null character',
      { q: 'a\u0000' },
      'q',
      'Search text contains an invalid character',
    ],
    [
      'a name with a null character',
      { name: '\u0000' },
      'name',
      'Name contains an invalid character',
    ],
    [
      'a venue with a null character',
      { venue: '\u0000' },
      'venue',
      'Venue contains an invalid character',
    ],
  ])('rejects %s', async (_description, params, field, message) => {
    const response = await search(params);

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Some fields are not valid',
      details: [{ field, message }],
    });
  });

  it('rejects a filter that is given twice', async () => {
    const response = await readEvents('/search?q=jazz&q=rock');

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'q', message: 'Search text must be given once' },
    ]);
  });

  it('reports every invalid filter at once', async () => {
    const response = await search({ category: 'CIRCUS', minPrice: 'x', from: 'y' });

    expect(response.status).toBe(400);
    expect(response.body.error.details.map((detail: { field: string }) => detail.field)).toEqual([
      'category',
      'from',
      'minPrice',
    ]);
  });

  it('accepts equal limits', async () => {
    const response = await search({
      minPrice: '500',
      maxPrice: '500.00',
      from: '2030-03-01',
      to: '2030-03-01',
    });

    expect(response.status).toBe(200);
  });
});
