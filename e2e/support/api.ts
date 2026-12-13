import { randomUUID } from 'node:crypto';

import { config } from './config';
import { inDays } from './dates';

export interface Session {
  token: string;
  user: { id: string; name: string; email: string; role: 'USER' | 'ADMIN' };
}

export interface TestUser extends Session {
  password: string;
}

export interface NewEvent {
  code: string;
  name: string;
  venue: string;
  category: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'OTHER';
  startsAt: string;
  price: number;
  seatsAvailable: number;
  description?: string;
}

export type TestEvent = NewEvent & { id: string };

const uniqueId = () => randomUUID().slice(0, 8).toUpperCase();

// What to do when the API answers "too many requests".
const RATE_LIMIT_HINT = config.isLocalApi
  ? 'Raise AUTH_RATE_LIMIT in backend/.env and restart the backend.'
  : 'The live site allows 30 logins and registrations in 15 minutes. Wait and run the tests again.';

/** Calls the API and fails with its answer when that is an error. */
export async function request<T>(
  method: string,
  path: string,
  body?: object,
  token?: string,
): Promise<T> {
  const response = await fetch(config.apiUrl + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) {
    const hint = response.status === 429 ? ` ${RATE_LIMIT_HINT}` : '';
    throw new Error(`${method} ${path} gave ${response.status}: ${await response.text()}${hint}`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

/** An account with a unique email address that is not registered yet. */
export function newAccount(name = 'Test User') {
  const id = uniqueId();
  return { name, email: `e2e-${id}@example.com`, password: `password-${id}` };
}

/** Registers a new user with a unique email address. */
export async function createUser(name?: string): Promise<TestUser> {
  const account = newAccount(name);
  const session = await request<Session>('POST', '/auth/register', account);
  return { ...session, password: account.password };
}

export function logIn(account: { email: string; password: string }): Promise<Session> {
  return request<Session>('POST', '/auth/login', account);
}

let adminSession: Promise<Session> | undefined;

/** Logs in the seeded admin, once for the whole run. */
export function loginAdmin(): Promise<Session> {
  const { email, password } = config.admin;
  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD, see .env.example');
  }
  adminSession ??= logIn({ email, password });
  return adminSession;
}

/** An event for one test that does not exist yet: in a week, with 10 seats and a unique code and name. */
export function newEvent(changes: Partial<NewEvent> = {}): NewEvent {
  const id = uniqueId();
  return {
    code: `E2E-${id}`,
    name: `Test event ${id}`,
    venue: 'Test Hall',
    category: 'CONCERT',
    startsAt: inDays(7).toISOString(),
    price: 100,
    seatsAvailable: 10,
    ...changes,
  };
}

/** Creates an event for one test, see newEvent. */
export async function createEvent(changes: Partial<NewEvent> = {}): Promise<TestEvent> {
  const { token } = await loginAdmin();
  return request<TestEvent>('POST', '/events', newEvent(changes), token);
}

/** All events that have not started yet. */
export async function listEvents(): Promise<TestEvent[]> {
  const { token } = await loginAdmin();
  return request<TestEvent[]>('GET', '/events', undefined, token);
}

interface ApiBooking {
  id: string;
  eventId: string;
  canCancel: boolean;
}

export async function bookTickets(
  { token }: Session,
  eventId: string,
  tickets: number,
): Promise<ApiBooking> {
  return request<ApiBooking>('POST', `/events/${eventId}/book`, { tickets }, token);
}

/** Cancels what is still booked, because an event with confirmed bookings cannot be deleted. */
export async function cancelAllBookings({ token }: Session): Promise<void> {
  const bookings = await request<ApiBooking[]>('GET', '/bookings/me', undefined, token);
  for (const { id, canCancel } of bookings) {
    if (canCancel) await request('POST', `/bookings/${id}/cancel`, undefined, token);
  }
}

/** Deletes an event. The API refuses this while the event has a confirmed booking. */
export async function deleteEvent(id: string): Promise<void> {
  const { token } = await loginAdmin();
  await request('DELETE', `/events/${id}`, undefined, token);
}
