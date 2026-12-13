import type { Credentials } from './authContext';

export interface Registration extends Credentials {
  name: string;
  confirmPassword: string;
}

/** A message for each field that is not right. */
export type FormErrors<Values> = { [Field in keyof Values]?: string };

export function validateRegistration(_values: Registration): FormErrors<Registration> {
  throw new Error('Not implemented');
}

export function validateLogin(_values: Credentials): FormErrors<Credentials> {
  throw new Error('Not implemented');
}
