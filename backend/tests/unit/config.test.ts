import { loadAdminConfig, loadConfig } from '../../src/config/config';

describe('loadConfig', () => {
  it('reads the settings from the environment', () => {
    const env = { PORT: '5050', JWT_SECRET: 'top-secret', JWT_EXPIRES_IN: '15m' };

    expect(loadConfig(env)).toEqual({
      port: 5050,
      jwt: { secret: 'top-secret', expiresIn: '15m' },
    });
  });

  it('has defaults for everything except the secret', () => {
    expect(loadConfig({ JWT_SECRET: 'top-secret' })).toEqual({
      port: 4000,
      jwt: { secret: 'top-secret', expiresIn: '1h' },
    });
  });

  it.each([{}, { JWT_SECRET: '' }])('refuses to start without JWT_SECRET (%j)', (env) => {
    expect(() => loadConfig(env)).toThrow('JWT_SECRET is required');
  });

  it('refuses a port that is not a number', () => {
    expect(() => loadConfig({ JWT_SECRET: 'x', PORT: 'abc' })).toThrow(/PORT/);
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
