import { logInAs, seatsOf } from '../helpers/bookingApi';
import { now, storeEvent } from '../helpers/eventListing';

describe('POST /api/bookings/:id/cancel', () => {
  let asha: Awaited<ReturnType<typeof logInAs>>;

  beforeEach(async () => {
    asha = await logInAs('Asha');
  });

  it('cancels the booking and returns its tickets to the event', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const booked = await asha.book(event.id, 3);

    const response = await asha.cancel(booked.body.id);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ...booked.body, status: 'CANCELLED', cancelledAt: now });
    expect(await seatsOf(event.id)).toBe(10);
    expect((await asha.myBookings()).body).toMatchObject([
      { id: booked.body.id, status: 'CANCELLED', cancelledAt: now, canCancel: false },
    ]);
  });

  it('leaves other bookings of the same event alone', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 10 });
    const first = await asha.book(event.id, 3);
    const second = await asha.book(event.id, 2);

    await asha.cancel(first.body.id);

    expect(await seatsOf(event.id)).toBe(8);
    expect((await asha.myBookings()).body).toContainEqual(
      expect.objectContaining({ id: second.body.id, status: 'CONFIRMED', canCancel: true }),
    );
  });

  it('lets someone else book the returned seats', async () => {
    const event = await storeEvent('JAZZ', { seatsAvailable: 1 });
    const ravi = await logInAs('Ravi');
    const booked = await asha.book(event.id, 1);
    expect((await ravi.book(event.id, 1)).body.error.code).toBe('SOLD_OUT');

    await asha.cancel(booked.body.id);

    expect((await ravi.book(event.id, 1)).status).toBe(201);
  });
});
