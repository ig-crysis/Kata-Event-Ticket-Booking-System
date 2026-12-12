import { z } from 'zod';

import { parseInput } from './parseInput';

const idSchema = z.object({ id: z.uuid({ error: 'Id is not valid' }) });

/** Returns the :id of the URL, or throws a ValidationError when it is not a UUID. */
export function parseId(params: unknown): string {
  return parseInput(idSchema, params).id;
}
