import { z } from 'zod';

import type { AppOptions } from '../app';

function parseEnv<T extends z.ZodType>(schema: T, env: NodeJS.ProcessEnv): z.infer<T> {
  const result = schema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export interface Config {
  port: number;
  jwt: { secret: string; expiresIn: string };
  app: AppOptions;
}

const required = (name: string) => {
  const message = `${name} is required`;
  return z.string({ error: message }).refine((value) => value.trim() !== '', message);
};

/** True for what a browser sends as Origin, such as "https://tickets.example.com". */
function isWebOrigin(text: string): boolean {
  return /^https?:/.test(text) && URL.canParse(text) && new URL(text).origin === text;
}

const originList = z
  .string()
  .transform((list) => list.split(',').map((origin) => origin.trim()))
  .refine(
    (origins) => origins.every(isWebOrigin),
    'CORS_ORIGIN must list origins such as https://tickets.example.com, without a path',
  );

// These values are public, because .env.example is part of the repository.
const EXAMPLE_JWT_SECRET = 'change-me-to-a-long-random-string';
const EXAMPLE_ADMIN_PASSWORD = 'change-me-please';

const MIN_SECRET_LENGTH = 32;

const envSchema = z.object({
  NODE_ENV: z.string().optional(),
  DATABASE_URL: required('DATABASE_URL'), // Read by Prisma itself.
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  JWT_SECRET: required('JWT_SECRET'),
  JWT_EXPIRES_IN: z
    .string()
    .regex(
      /^[1-9]\d*[smhd]$/,
      'JWT_EXPIRES_IN must be a number with a unit, such as 30s, 15m, 1h or 7d',
    )
    .default('1h'),
  CORS_ORIGIN: originList.prefault('http://localhost:5173'),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(30),
  TRUSTED_PROXIES: z.coerce.number().int().min(0).default(0),
});

/** On a public server a missing or weak value must stop the start instead of getting a default. */
const productionEnvSchema = envSchema.extend({
  DIRECT_URL: required('DIRECT_URL'), // Read by "prisma migrate deploy".
  JWT_SECRET: required('JWT_SECRET')
    .refine(
      (secret) => secret.trim().length >= MIN_SECRET_LENGTH,
      `JWT_SECRET must have at least ${MIN_SECRET_LENGTH} characters in production`,
    )
    .refine(
      (secret) => secret.trim() !== EXAMPLE_JWT_SECRET,
      'JWT_SECRET must not be the example from .env.example',
    ),
  CORS_ORIGIN: required('CORS_ORIGIN').pipe(originList),
});

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const isProduction = env.NODE_ENV === 'production';
  const settings = parseEnv(isProduction ? productionEnvSchema : envSchema, env);
  return {
    port: settings.PORT,
    jwt: { secret: settings.JWT_SECRET, expiresIn: settings.JWT_EXPIRES_IN },
    app: {
      corsOrigins: settings.CORS_ORIGIN,
      authRateLimit: settings.AUTH_RATE_LIMIT,
      trustedProxies: settings.TRUSTED_PROXIES,
      logRequests: settings.NODE_ENV !== 'test',
    },
  };
}

export interface AdminConfig {
  name: string;
  email: string;
  password: string;
}

function isLocalDatabase(url: string | undefined): boolean {
  if (!url || !URL.canParse(url)) return false;
  return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
}

const adminEnvSchema = z
  .object({
    DATABASE_URL: z.string().optional(),
    ADMIN_NAME: z.string().trim().min(1),
    ADMIN_EMAIL: z.string().trim().pipe(z.email()),
    ADMIN_PASSWORD: z.string().min(8),
  })
  .refine(
    (env) => env.ADMIN_PASSWORD !== EXAMPLE_ADMIN_PASSWORD || isLocalDatabase(env.DATABASE_URL),
    'ADMIN_PASSWORD must not be the example from .env.example on a database that is not local',
  );

export function loadAdminConfig(env: NodeJS.ProcessEnv): AdminConfig {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parseEnv(adminEnvSchema, env);
  return { name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD };
}
