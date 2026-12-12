import 'dotenv/config';

/** Never falls back to DATABASE_URL: tests truncate every table. */
export function testDatabaseUrl(): string {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) {
    throw new Error('DATABASE_URL_TEST is not set. Copy .env.example to .env first.');
  }
  if (url === process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL_TEST must not point at the same database as DATABASE_URL.');
  }
  return url;
}
