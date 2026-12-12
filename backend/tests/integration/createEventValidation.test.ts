import { callEvents, jazzNight } from '../helpers/eventApi';
import { invalidEventFields } from '../helpers/invalidEventFields';
import { prisma } from '../helpers/testDatabase';

describe('POST /api/events validation', () => {
  it.each(invalidEventFields)('rejects %s', async (_description, field, value, message) => {
    const response = await callEvents('post', '', { ...jazzNight, [field]: value });

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Some fields are not valid',
      details: [{ field, message }],
    });
    expect(await prisma.event.count()).toBe(0);
  });

  it('reports every missing field at once', async () => {
    const response = await callEvents('post', '', {});

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'code', message: 'Code is required' },
      { field: 'name', message: 'Name is required' },
      { field: 'venue', message: 'Venue is required' },
      {
        field: 'category',
        message: 'Category must be one of CONCERT, CONFERENCE, SPORTS, THEATRE, OTHER',
      },
      { field: 'startsAt', message: 'Start must be an ISO 8601 date and time' },
      { field: 'price', message: 'Price must be a number' },
      { field: 'seatsAvailable', message: 'Seats must be a whole number of 0 or more' },
    ]);
  });

  it('accepts a free, sold-out event and trims its text', async () => {
    const response = await callEvents('post', '', {
      ...jazzNight,
      code: ' abc ',
      name: '  Jazz Night ',
      venue: ' Town Hall  ',
      price: 0,
      seatsAvailable: 0,
      description: '   ',
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      code: 'ABC',
      name: 'Jazz Night',
      venue: 'Town Hall',
      price: 0,
      seatsAvailable: 0,
      description: null,
    });
  });

  it('accepts the highest price and stores a start with an offset in UTC', async () => {
    const response = await callEvents('post', '', {
      ...jazzNight,
      price: 99_999_999.99,
      startsAt: '2099-06-01T19:30:00+05:30',
    });

    expect(response.status).toBe(201);
    expect(response.body.price).toBe(99_999_999.99);
    expect(response.body.startsAt).toBe('2099-06-01T14:00:00.000Z');
  });
});
