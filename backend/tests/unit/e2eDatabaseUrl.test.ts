import { e2eDatabaseUrl } from '../helpers/e2eDatabaseUrl';

const LOCAL = 'postgresql://tickets:tickets@localhost:5433/tickets_e2e?schema=public';

describe('e2eDatabaseUrl', () => {
  it.each([LOCAL, LOCAL.replace('localhost', '127.0.0.1')])('accepts %s', (url) => {
    expect(e2eDatabaseUrl({ DATABASE_URL: url })).toBe(url);
  });

  it.each([
    ['is missing', undefined],
    ['is not an address', 'tickets_e2e'],
    ['is on another computer', LOCAL.replace('localhost', 'db.example.com')],
    ['only looks local', LOCAL.replace('localhost', 'localhost.example.com')],
    ['is the development database', LOCAL.replace('tickets_e2e', 'tickets_dev')],
    ['is the database of the integration tests', LOCAL.replace('tickets_e2e', 'tickets_test')],
    ['has the name only as a part', LOCAL.replace('tickets_e2e', 'my_tickets_e2e_old')],
    ['sends the connection elsewhere', `${LOCAL}&host=db.example.com`],
  ])('refuses a database that %s, because it is deleted', (_case, url) => {
    expect(() => e2eDatabaseUrl({ DATABASE_URL: url })).toThrow(
      'DATABASE_URL must be the local database tickets_e2e',
    );
  });

  it('never shows the password of a refused address', () => {
    const url = 'postgresql://owner:s3cret-pass@db.example.com/tickets';

    expect(() => e2eDatabaseUrl({ DATABASE_URL: url })).toThrow(/^(?!.*s3cret-pass)/);
  });
});
