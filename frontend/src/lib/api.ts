import { expireSession, getSession } from '../auth/session';
import { createApiClient } from './apiClient';
import { readApiUrl } from './apiUrl';

/** The API of this site, called as the logged-in user. */
export const api = createApiClient({
  baseUrl: readApiUrl(import.meta.env.VITE_API_URL),
  getToken: () => getSession()?.token ?? null,
  onSessionExpired: expireSession,
});
