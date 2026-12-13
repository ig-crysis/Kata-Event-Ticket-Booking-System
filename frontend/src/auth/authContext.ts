import { createContext, useContext } from 'react';

import type { User } from './session';

export interface Credentials {
  email: string;
  password: string;
}

export interface Auth {
  /** Null when nobody is logged in. */
  user: User | null;
  isAdmin: boolean;
  /** Fails with an ApiError, such as INVALID_CREDENTIALS. */
  login: (credentials: Credentials) => Promise<void>;
  /** Creates the account and logs in. Fails with an ApiError, such as EMAIL_TAKEN. */
  register: (account: Credentials & { name: string }) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<Auth | null>(null);

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs an AuthProvider around it');
  return auth;
}
