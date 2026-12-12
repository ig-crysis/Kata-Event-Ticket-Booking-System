import { z } from 'zod';

import { isStorableText } from './storableText';

/** Trimmed text that the database can store. `typeRule` is the message when it is not a string. */
export const text = (label: string, maxLength: number, typeRule: string) =>
  z
    .string({ error: typeRule })
    .trim()
    .max(maxLength, `${label} is too long`)
    .refine(isStorableText, `${label} contains an invalid character`);

export const requiredText = (label: string, maxLength: number) =>
  text(label, maxLength, `${label} is required`).min(1, `${label} is required`);
