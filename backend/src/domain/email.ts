/** Emails are compared and stored in this form. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}
