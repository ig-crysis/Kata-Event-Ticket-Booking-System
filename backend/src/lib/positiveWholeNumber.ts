import { z } from 'zod';

/** A whole number of 1 or more. Every other value gets the same message. */
export const positiveWholeNumber = (rule: string) =>
  z.number({ error: rule }).refine((value) => Number.isInteger(value) && value >= 1, rule);
