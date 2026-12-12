/** Event codes are compared and stored in this form. */
export function normaliseEventCode(code: string): string {
  return code.trim().toUpperCase();
}
