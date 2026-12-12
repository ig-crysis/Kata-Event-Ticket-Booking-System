const STORAGE_KEY = 'tearline.session';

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

type Listener = () => void;

const sessionListeners = new Set<Listener>();
const expiryListeners = new Set<Listener>();

/** The last text that was read, so that an unchanged session stays the same object. */
let lastRead: { text: string | null; session: Session | null } = { text: null, session: null };

function parseSession(text: string | null): Session | null {
  try {
    const session = JSON.parse(text ?? 'null') as Partial<Session> | null;
    return session?.token && session.user ? (session as Session) : null;
  } catch {
    return null;
  }
}

/** The logged-in user in localStorage. Kept outside React, because the API client needs it too. */
export function getSession(): Session | null {
  const text = localStorage.getItem(STORAGE_KEY);
  if (text !== lastRead.text) lastRead = { text, session: parseSession(text) };
  return lastRead.session;
}

const notify = (listeners: Set<Listener>) => listeners.forEach((listener) => listener());

export function saveSession(session: Session): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  notify(sessionListeners);
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY);
  notify(sessionListeners);
}

/** Clears the session if it still uses this token, and tells the listeners that it expired. */
export function expireSession(token: string): void {
  if (getSession()?.token !== token) return;
  clearSession();
  notify(expiryListeners);
}

/** Calls the listener after every change, also when another tab logs in or out. */
export function subscribeToSession(listener: Listener): () => void {
  sessionListeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    sessionListeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function subscribeToExpiry(listener: Listener): () => void {
  expiryListeners.add(listener);
  return () => void expiryListeners.delete(listener);
}
