import { logInAs, seatsOf } from '../helpers/bookingApi';
import { storeEvent } from '../helpers/eventListing';
import { prisma } from '../helpers/testDatabase';

describe('POST /api/events/:id/book ticket count', () => {
  it.each<[string, object | undefined]>([
    ['no body', undefined],
    ['a missing count', {}],
    ['an array as body', [2]],
    ['null', { tickets: null }],
    ['zero', { tickets: 0 }],
    ['a negative count', { tickets: -1 }],
    ['a decimal', { tickets: 2.5 }],
    ['a string', { tickets: '2' }],
    ['a boolean', { tickets: true }],
    ['a list', { tickets: [2] }],
  ])('rejects %s and leaves the seats alone', async (_description, body) => {
    const asha = await logInAs('Asha');
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });

    const response = await asha.send('post', `/events/${event.id}/book`, body);

    expect(response.status).toBe(400);
    expect(response.body.error).toEqual({
      code: 'INVALID_TICKET_COUNT',
      message: 'Tickets must be a whole number of 1 or more',
      details: [{ field: 'tickets', message: 'Tickets must be a whole number of 1 or more' }],
    });
    expect(await seatsOf(event.id)).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });
});
