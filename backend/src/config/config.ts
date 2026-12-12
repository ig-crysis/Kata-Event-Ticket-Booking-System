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

const envSchema = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  JWT_SECRET: z.string({ error: 'JWT_SECRET is required' }).min(1, 'JWT_SECRET is required'),
  JWT_EXPIRES_IN: z.string().min(1).default('1h'),
});

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const { PORT, JWT_SECRET, JWT_EXPIRES_IN } = parseEnv(envSchema, env);
  return {
    port: PORT,
    jwt: { secret: JWT_SECRET, expiresIn: JWT_EXPIRES_IN },
    app: { corsOrigins: [], authRateLimit: 0, trustedProxies: 0 }, // Not implemented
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
