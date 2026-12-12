import { z } from 'zod';

const BCRYPT_MAX_BYTES = 72;

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name is too long'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .pipe(z.email({ error: 'Email is not valid' })),
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must have at least 8 characters')
    .refine((password) => Buffer.byteLength(password) <= BCRYPT_MAX_BYTES, 'Password is too long'),
});

/** Only checks presence: telling which format rule failed would help nobody log in. */
export const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).trim().min(1, 'Email is required'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
