import type { Credentials } from './authContext';

export interface Registration extends Credentials {
  name: string;
  confirmPassword: string;
}

/** A message for each field that is not right. */
export type FormErrors<Values> = { [Field in keyof Values]?: string };

// The same rules as backend/src/modules/auth/auth.schemas.ts. The API checks everything again.
const MAX_NAME_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;
const EMAIL = /^(?:[\w'+-]+\.)*[\w'+-]*[\w+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

function checkName(name: string): string | undefined {
  const { length } = name.trim();
  if (length === 0) return 'Name is required';
  if (length > MAX_NAME_LENGTH) return 'Name is too long';
}

function checkEmail(email: string): string | undefined {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL.test(email.trim())) return 'Email is not valid';
}

function checkNewPassword(password: string): string | undefined {
  if (!password) return 'Password is required';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must have at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return 'Password is too long';
}

function checkRepeatedPassword(repeated: string, password: string): string | undefined {
  if (!repeated) return 'Repeat the password';
  if (repeated !== password) return 'The passwords do not match';
}

/** Leaves out the fields without a message. */
function onlyErrors<Values>(errors: FormErrors<Values>): FormErrors<Values> {
  return Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message),
  ) as FormErrors<Values>;
}

export function validateRegistration(values: Registration): FormErrors<Registration> {
  return onlyErrors<Registration>({
    name: checkName(values.name),
    email: checkEmail(values.email),
    password: checkNewPassword(values.password),
    confirmPassword: checkRepeatedPassword(values.confirmPassword, values.password),
  });
}

/** No format rules: telling which one failed would help nobody log in. */
export function validateLogin({ email, password }: Credentials): FormErrors<Credentials> {
  return onlyErrors<Credentials>({
    email: email.trim() ? undefined : 'Email is required',
    password: password ? undefined : 'Password is required',
  });
}
