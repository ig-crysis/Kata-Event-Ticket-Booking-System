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
