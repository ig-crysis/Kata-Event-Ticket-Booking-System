import { z } from 'zod';

import { parseBody } from './parseBody';

const idSchema = z.object({ id: z.uuid({ error: 'Id is not valid' }) });

/** Returns the :id of the URL, or throws a ValidationError when it is not a UUID. */
export function parseId(params: unknown): string {
  return parseBody(idSchema, params).id;
}
