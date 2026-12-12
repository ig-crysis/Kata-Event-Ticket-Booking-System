import { logInAs, seatsOf } from '../helpers/bookingApi';
import { callEvents, jazzNight } from '../helpers/eventApi';
import { storeEvent } from '../helpers/eventListing';

describe('PUT /api/events/:id seats', () => {
  const edit = (id: string, body: object) => callEvents('put', `/${id}`, body);

  it('changes the seats when they are still what the admin saw', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });

    const response = await edit(event.id, { seatsAvailable: 4, expectedSeatsAvailable: 10 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(4);
    expect(response.body).not.toHaveProperty('expectedSeatsAvailable');
    expect(await seatsOf(event.id)).toBe(4);
  });

  it('answers 409 and changes nothing when seats were booked in the meantime', async () => {
    const event = await storeEvent('JAZZ', { name: 'Old', seatsAvailable: 10 });
    const asha = await logInAs('Asha');
    await asha.book(event.id, 3);

    const response = await edit(event.id, {
      name: 'New',
      seatsAvailable: 10,
      expectedSeatsAvailable: 10,
    });

    expect(response.status).toBe(409);
    expect(response.body.error).toEqual({
      code: 'SEATS_CHANGED',
      message: 'The available seats changed to 7 in the meantime, please check and try again',
    });
    expect(await seatsOf(event.id)).toBe(7);
    expect((await callEvents('get', `/${event.id}`)).body.name).toBe('Old');
  });

  it('changes the seats when the admin does not say how many they saw', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });

    const response = await edit(event.id, { seatsAvailable: 50 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(50);
    expect(await seatsOf(event.id)).toBe(50);
  });

  it('accepts a complete event, as it was created', async () => {
    const created = await callEvents('post', '', jazzNight);

    const response = await edit(created.body.id, {
      ...jazzNight,
      name: 'Late Jazz',
      seatsAvailable: 80,
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...created.body, name: 'Late Jazz', seatsAvailable: 80 });
  });

  it.each([-1, 1.5, '10', null])('answers 400 for expected seats of %j', async (expected) => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });

    const response = await edit(event.id, { seatsAvailable: 5, expectedSeatsAvailable: expected });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe('expectedSeatsAvailable');
  });

  it('leaves the seats alone when only other fields are edited', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const asha = await logInAs('Asha');
    await asha.book(event.id, 3);

    const response = await edit(event.id, { price: 5, expectedSeatsAvailable: 10 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(7);
  });
});
