import { z } from 'zod';

export interface Config {
  port: number;
  jwt: { secret: string; expiresIn: string };
}

const envSchema = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  JWT_SECRET: z.string({ error: 'JWT_SECRET is required' }).min(1, 'JWT_SECRET is required'),
  JWT_EXPIRES_IN: z.string().min(1).default('1h'),
});

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`);
  }

  const { PORT, JWT_SECRET, JWT_EXPIRES_IN } = result.data;
  return { port: PORT, jwt: { secret: JWT_SECRET, expiresIn: JWT_EXPIRES_IN } };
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
  const result = adminEnvSchema.safeParse(env);
  if (!result.success) {
    throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`);
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = result.data;
  return { name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD };
}
