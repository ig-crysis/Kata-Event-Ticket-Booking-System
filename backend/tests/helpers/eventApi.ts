import request from 'supertest';

import type { Role } from '../../src/domain/user';
import { JwtTokenService } from '../../src/lib/jwtTokenService';
import { SystemClock } from '../../src/lib/systemClock';
import { createTestApp, testJwt } from './testApp';

const tokens = new JwtTokenService(testJwt, new SystemClock());

/** A login token for a user with this role. */
export function tokenFor(role: Role): string {
  return tokens.issue({ userId: '5d0f7f0e-3c1c-4f0a-9d8e-0a4a3c1b2d10', role });
}

export const jazzNight = {
  code: 'JAZZ-2099',
  name: 'Jazz Night',
  venue: 'Town Hall',
  category: 'CONCERT',
  startsAt: '2099-06-01T19:30:00.000Z',
  price: 499.5,
  seatsAvailable: 120,
  description: 'An evening of live jazz',
};

type Method = 'get' | 'post' | 'put' | 'delete';

/** Calls the events API as an admin, a regular user, or nobody (null). */
export function callEvents(method: Method, path = '', body?: object, role: Role | null = 'ADMIN') {
  const call = request(createTestApp())[method](`/api/events${path}`);
  if (role) call.set('Authorization', `Bearer ${tokenFor(role)}`);
  return body ? call.send(body) : call;
}
