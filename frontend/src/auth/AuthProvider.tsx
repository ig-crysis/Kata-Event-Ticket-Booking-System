import type { ReactNode } from 'react';

import { type Auth, AuthContext } from './authContext';

const nobody: Auth = {
  user: null,
  isAdmin: false,
  login: () => Promise.resolve(),
  register: () => Promise.resolve(),
  logout: () => undefined,
};

export function AuthProvider({ children }: { children: ReactNode }) {
  return <AuthContext value={nobody}>{children}</AuthContext>;
}
