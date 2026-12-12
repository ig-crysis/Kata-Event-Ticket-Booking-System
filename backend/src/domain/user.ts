export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

/** What the API may show about a user. */
export type PublicUser = Omit<User, 'passwordHash'>;
