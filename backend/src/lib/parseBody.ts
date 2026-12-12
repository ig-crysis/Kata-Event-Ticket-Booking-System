import { z } from 'zod';

import { ValidationError } from '../errors/AppError';

/** Returns the validated body, or throws a ValidationError listing every invalid field. */
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body ?? {});
  if (!result.success) {
    throw new ValidationError('Some fields are not valid', {
      details: result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}
