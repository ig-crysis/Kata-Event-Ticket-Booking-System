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
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173')
    .transform((list) => list.split(',').map((origin) => origin.trim()))
    .refine(
      (origins) => origins.every(isWebOrigin),
      'CORS_ORIGIN must list origins such as https://tickets.example.com, without a path',
    ),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(30),
  TRUSTED_PROXIES: z.coerce.number().int().min(0).default(0),
});

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const settings = parseEnv(envSchema, env);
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

const adminEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1),
  ADMIN_EMAIL: z.string().trim().pipe(z.email()),
  ADMIN_PASSWORD: z.string().min(8),
});

export function loadAdminConfig(env: NodeJS.ProcessEnv): AdminConfig {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parseEnv(adminEnvSchema, env);
  return { name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD };
}
