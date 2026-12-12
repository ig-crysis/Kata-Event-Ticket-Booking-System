/** PostgreSQL cannot store the null character, so text that reaches a query must not have one. */
export function hasNoNullCharacter(text: string): boolean {
  return !text.includes('\u0000');
}
