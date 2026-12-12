import { z } from 'zod';

import { isStorableText } from '../../lib/storableText';
import { requiredText } from '../../lib/textSchemas';

const BCRYPT_MAX_BYTES = 72;

export const registerSchema = z.object({
  name: requiredText('Name', 100),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .pipe(z.email({ error: 'Email is not valid' })),
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must have at least 8 characters')
    .refine((password) => Buffer.byteLength(password) <= BCRYPT_MAX_BYTES, 'Password is too long'),
});

/** No format rules: telling which one failed would help nobody log in. */
export const loginSchema = z.object({
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .min(1, 'Email is required')
    .refine(isStorableText, 'Email contains an invalid character'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
