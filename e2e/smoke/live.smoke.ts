import assert from 'node:assert/strict';

import { createUser, loginAdmin, request, type TestEvent, type TestUser } from '../support/api';
import { config } from '../support/config';

interface Booking {
  id: string;
  status: 'CONFIRMED' | 'CANCELLED';
  tickets: number;
}

/**
 * Follows one visitor through the live API. It leaves one test account and one cancelled booking
 * behind, and gives back the ticket that it books.
 */
describe(`Live check of ${config.apiUrl} and ${config.baseUrl}`, () => {
  let user: TestUser;
  let event: TestEvent;
  let booking: Booking;

  const seatsLeft = async () =>
    (await request<TestEvent>('GET', `/events/${event.id}`, undefined, user.token)).seatsAvailable;

  const originAllowedFor = async (origin: string) => {
    const response = await fetch(`${config.apiUrl}/health`, { headers: { Origin: origin } });
    return response.headers.get('access-control-allow-origin');
  };

  it('TC-LIVE-01: the API is up', async () => {
    assert.deepEqual(await request('GET', '/health'), { status: 'ok' });
  });

  it('TC-LIVE-02: only the website may call the API from a browser', async () => {
    const website = new URL(config.baseUrl).origin;
    assert.equal(await originAllowedFor(website), website);
    assert.equal(await originAllowedFor('https://evil.example'), null);
  });

  it('TC-LIVE-03: the website answers on every address', async () => {
    for (const path of ['/', '/bookings', '/admin']) {
      const response = await fetch(config.baseUrl + path);
      assert.equal(response.status, 200, path);
      assert.match(await response.text(), /<div id="root">/, path);
    }
  });

  it('TC-LIVE-04: a visitor can register and log in', async () => {
    user = await createUser('Live Check');
    const {
      user: { email },
      password,
    } = user;

    const session = await request<TestUser>('POST', '/auth/login', { email, password });

    assert.equal(session.user.role, 'USER');
  });

  it('TC-LIVE-05: there are upcoming events, and the search finds one', async () => {
    const events = await request<TestEvent[]>('GET', '/events', undefined, user.token);
    const bookable = events.find(({ seatsAvailable }) => seatsAvailable > 0);
    assert.ok(bookable, 'There is no event with seats. Run "npm run db:seed:demo" in backend/.');
    event = bookable;

    const query = new URLSearchParams({ q: event.name }).toString();
    const found = await request<TestEvent[]>(
      'GET',
      `/events/search?${query}`,
      undefined,
      user.token,
    );
    assert.ok(found.some(({ id }) => id === event.id));
  });

  it('TC-LIVE-06: a ticket can be booked', async () => {
    const seats = await seatsLeft();

    booking = await request<Booking>(
      'POST',
      `/events/${event.id}/book`,
      { tickets: 1 },
      user.token,
    );

    assert.equal(booking.status, 'CONFIRMED');
    assert.equal(await seatsLeft(), seats - 1);
  });

  it('TC-LIVE-07: the booking can be cancelled, which returns the ticket', async () => {
    const seats = await seatsLeft();

    await request('POST', `/bookings/${booking.id}/cancel`, undefined, user.token);

    const bookings = await request<Booking[]>('GET', '/bookings/me', undefined, user.token);
    assert.deepEqual(
      bookings.map(({ id, status }) => [id, status]),
      [[booking.id, 'CANCELLED']],
    );
    assert.equal(await seatsLeft(), seats + 1);
  });

  it('TC-LIVE-08: the admin can log in', async function () {
    if (!config.admin.password) this.skip();

    assert.equal((await loginAdmin()).user.role, 'ADMIN');
  });

  it('TC-LIVE-09: the rate limit recognises a visitor, also with a made-up address', async () => {
    // Requests at the same time use separate connections, so they can take different proxies.
    const visitors = await Promise.all(
      [1, 2, 3, 4, 5, 6].map(async (n) => {
        const response = await fetch(`${config.apiUrl}/auth/login`, {
          method: 'POST',
          headers: { 'X-Forwarded-For': `203.0.113.${n}` },
        });
        return /pk=:([^:]+):/.exec(response.headers.get('ratelimit-policy') ?? '')?.[1];
      }),
    );

    assert.ok(visitors[0], 'The answer has no RateLimit-Policy header.');
    assert.equal(new Set(visitors).size, 1, 'TRUSTED_PROXIES does not match the hosting service.');
  });
});
