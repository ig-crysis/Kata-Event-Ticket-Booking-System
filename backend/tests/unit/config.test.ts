import { loadAdminConfig, loadConfig } from '../../src/config/config';

describe('loadConfig', () => {
  const required = {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/tickets',
    JWT_SECRET: 'top-secret',
  };

  it('reads the settings from the environment', () => {
    const env = {
      ...required,
      PORT: '5050',
      JWT_EXPIRES_IN: '15m',
      CORS_ORIGIN: 'https://tickets.example.com, https://admin.example.com',
      AUTH_RATE_LIMIT: '100',
      TRUSTED_PROXIES: '1',
    };

    expect(loadConfig(env)).toEqual({
      port: 5050,
      jwt: { secret: 'top-secret', expiresIn: '15m' },
      app: {
        corsOrigins: ['https://tickets.example.com', 'https://admin.example.com'],
        authRateLimit: 100,
        trustedProxies: 1,
        logRequests: true,
      },
    });
  });

  it('has defaults for everything except the database and the secret', () => {
    expect(loadConfig(required)).toEqual({
      port: 4000,
      jwt: { secret: 'top-secret', expiresIn: '1h' },
      app: {
        corsOrigins: ['http://localhost:5173'],
        authRateLimit: 30,
        trustedProxies: 0,
        logRequests: true,
      },
    });
  });

  it('turns request logging off in tests', () => {
    expect(loadConfig({ ...required, NODE_ENV: 'test' }).app.logRequests).toBe(false);
  });

  it.each(['DATABASE_URL', 'JWT_SECRET'])('refuses to start without %s', (name) => {
    const message = `${name} is required`;

    expect(() => loadConfig({ ...required, [name]: undefined })).toThrow(message);
    expect(() => loadConfig({ ...required, [name]: '' })).toThrow(message);
    expect(() => loadConfig({ ...required, [name]: '   ' })).toThrow(message);
  });

  it('names every wrong setting at once, without showing secrets', () => {
    const start = () => loadConfig({ JWT_SECRET: 'top-secret', PORT: 'abc', JWT_EXPIRES_IN: 'x' });

    expect(start).toThrow(/DATABASE_URL[^]*JWT_EXPIRES_IN|JWT_EXPIRES_IN[^]*DATABASE_URL/);
    expect(start).toThrow(/PORT/);
    expect(start).not.toThrow(/top-secret/);
  });

  it.each(['30s', '15m', '1h', '7d'])('accepts a token lifetime of %s', (lifetime) => {
    expect(loadConfig({ ...required, JWT_EXPIRES_IN: lifetime }).jwt.expiresIn).toBe(lifetime);
  });

  it.each(['soon', '3600', '0h', '-1h', '1.5h', '1 fortnight'])(
    'refuses a token lifetime of %s',
    (lifetime) => {
      expect(() => loadConfig({ ...required, JWT_EXPIRES_IN: lifetime })).toThrow(
        'JWT_EXPIRES_IN must be a number with a unit, such as 30s, 15m, 1h or 7d',
      );
    },
  );

  it.each([
    '*',
    'localhost:5173',
    'https://tickets.example.com/',
    'https://tickets.example.com/app',
    'ftp://tickets.example.com',
    'https://tickets.example.com,',
  ])('refuses %s as CORS_ORIGIN, because a browser would never send it', (origin) => {
    expect(() => loadConfig({ ...required, CORS_ORIGIN: origin })).toThrow(
      'CORS_ORIGIN must list origins such as https://tickets.example.com, without a path',
    );
  });

  it.each([
    ['PORT', 'abc'],
    ['PORT', '65536'],
    ['AUTH_RATE_LIMIT', '0'],
    ['AUTH_RATE_LIMIT', 'many'],
    ['TRUSTED_PROXIES', '-1'],
    ['TRUSTED_PROXIES', 'true'],
  ])('refuses %s=%s', (name, value) => {
    expect(() => loadConfig({ ...required, [name]: value })).toThrow(name);
  });
});

describe('loadAdminConfig', () => {
  const env = {
    ADMIN_NAME: 'Admin',
    ADMIN_EMAIL: 'admin@example.com',
    ADMIN_PASSWORD: 'admin-pass',
  };

  it('reads the admin account from the environment', () => {
    expect(loadAdminConfig(env)).toEqual({
      name: 'Admin',
      email: 'admin@example.com',
      password: 'admin-pass',
    });
  });

  it.each(['ADMIN_NAME', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'])('requires %s', (name) => {
    expect(() => loadAdminConfig({ ...env, [name]: undefined })).toThrow(name);
  });

  it('refuses an admin password under 8 characters', () => {
    expect(() => loadAdminConfig({ ...env, ADMIN_PASSWORD: 'short' })).toThrow('ADMIN_PASSWORD');
  });
});
