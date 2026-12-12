const NULL_OR_LONE_SURROGATE = /[\0\p{Surrogate}]/u;

/** PostgreSQL stores neither the null character nor half of a surrogate pair (broken UTF-8). */
export function isStorableText(text: string): boolean {
  return !NULL_OR_LONE_SURROGATE.test(text);
}
