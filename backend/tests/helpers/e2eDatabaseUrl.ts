const DATABASE_NAME = 'tickets_e2e';

/** True only for the address that the browser tests use. An option could lead to another server. */
function isLocalE2eDatabase(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { hostname, pathname, searchParams } = new URL(url);
  return (
    ['localhost', '127.0.0.1'].includes(hostname) &&
    pathname === `/${DATABASE_NAME}` &&
    [...searchParams.keys()].every((option) => option === 'schema')
  );
}

/** The address of the database for the browser tests. It is deleted before every run. */
export function e2eDatabaseUrl(env: NodeJS.ProcessEnv): string {
  const url = env.DATABASE_URL ?? '';
  if (!isLocalE2eDatabase(url)) {
    throw new Error(`DATABASE_URL must be the local database ${DATABASE_NAME}`);
  }
  return url;
}
