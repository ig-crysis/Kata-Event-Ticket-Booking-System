import jwt from 'jsonwebtoken';

import { UnauthorizedError } from '../../src/errors/AppError';
import { JwtTokenService } from '../../src/lib/jwtTokenService';
import { FixedClock } from '../helpers/fixedClock';

const options = { secret: 'unit-test-secret', expiresIn: '1h' };
const claims = { userId: 'user-1', role: 'ADMIN' as const };

describe('JwtTokenService', () => {
  let clock: FixedClock;
  let tokens: JwtTokenService;

  beforeEach(() => {
    clock = new FixedClock('2030-01-01T12:00:00.000Z');
    tokens = new JwtTokenService(options, clock);
  });

  it('puts the user id in sub, the role, and the expiry in the payload', () => {
    const issuedAt = Date.parse('2030-01-01T12:00:00.000Z') / 1000;

    expect(jwt.decode(tokens.issue(claims))).toEqual({
      sub: 'user-1',
      role: 'ADMIN',
      iat: issuedAt,
      exp: issuedAt + 3600,
    });
  });

  it('returns the claims of a valid token', () => {
    expect(tokens.verify(tokens.issue(claims))).toEqual(claims);
  });

  it('rejects a token once it has expired', () => {
    const token = tokens.issue(claims);

    clock.set('2030-01-01T12:59:59.000Z');
    expect(tokens.verify(token)).toEqual(claims);

    clock.set('2030-01-01T13:00:00.000Z');
    expect(() => tokens.verify(token)).toThrow(UnauthorizedError);
  });

  it.each([
    ['another secret', () => jwt.sign({ sub: 'user-1', role: 'ADMIN' }, 'other-secret')],
    ['no signature', () => jwt.sign({ sub: 'user-1', role: 'ADMIN' }, '', { algorithm: 'none' })],
    ['an unknown role', () => jwt.sign({ sub: 'user-1', role: 'ROOT' }, options.secret)],
    ['no user id', () => jwt.sign({ role: 'ADMIN' }, options.secret)],
    ['a nonsense format', () => 'not-a-token'],
  ])('rejects a token with %s', (_description, createToken) => {
    expect(() => tokens.verify(createToken())).toThrow(UnauthorizedError);
  });
});
