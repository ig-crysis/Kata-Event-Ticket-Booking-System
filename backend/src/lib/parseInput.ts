import { z } from 'zod';

import { InvalidFieldsError } from '../errors/AppError';

/** Returns the validated input, or throws an InvalidFieldsError listing every invalid field. */
export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input ?? {});
  if (!result.success) {
    throw new InvalidFieldsError(
      result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
    );
  }
  return result.data;
}
