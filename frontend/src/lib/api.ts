import { expireSession, getSession } from '../auth/session';
import { createApiClient } from './apiClient';

/** The API of this site, called as the logged-in user. */
export const api = createApiClient({
  baseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api',
  getToken: () => getSession()?.token ?? null,
  onSessionExpired: expireSession,
});
