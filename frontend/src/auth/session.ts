export interface User {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface Session {
  token: string;
  user: User;
}

/** The logged-in user in localStorage. Kept outside React, because the API client needs it too. */
export function getSession(): Session | null {
  return null;
}

export function saveSession(_session: Session): void {}

export function clearSession(): void {}

/** Clears the session if it still uses this token, and tells the listeners that it expired. */
export function expireSession(_token: string): void {}

/** Calls the listener after every change, also when another tab logs in or out. */
export function subscribeToSession(_listener: () => void): () => void {
  return () => undefined;
}

export function subscribeToExpiry(_listener: () => void): () => void {
  return () => undefined;
}
