import { type ReactNode, useEffect, useMemo, useSyncExternalStore } from 'react';

import { api } from '../lib/api';
import { useToast } from '../toast/toastContext';
import { type Auth, AuthContext } from './authContext';
import {
  clearSession,
  getSession,
  saveSession,
  type Session,
  subscribeToExpiry,
  subscribeToSession,
} from './session';

export function AuthProvider({ children }: { children: ReactNode }) {
  const user = useSyncExternalStore(subscribeToSession, getSession)?.user ?? null;
  const showToast = useToast();

  // The route guards take the person to the login page as soon as the user is gone.
  useEffect(
    () => subscribeToExpiry(() => showToast('Your session has expired. Log in again.', 'error')),
    [showToast],
  );

  const auth = useMemo<Auth>(
    () => ({
      user,
      isAdmin: user?.role === 'ADMIN',
      login: async (credentials) =>
        saveSession(await api.post<Session>('/auth/login', credentials)),
      register: async (account) => saveSession(await api.post<Session>('/auth/register', account)),
      logout: clearSession,
    }),
    [user],
  );

  return <AuthContext value={auth}>{children}</AuthContext>;
}
