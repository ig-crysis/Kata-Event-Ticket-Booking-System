import type { Session } from '../auth/session';

export const userSession: Session = {
  token: 'user-token',
  user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com', role: 'USER' },
};

export const adminSession: Session = {
  token: 'admin-token',
  user: { id: 'a1', name: 'Max Admin', email: 'max@example.com', role: 'ADMIN' },
};

/** Puts a session where the site looks for it when it starts. */
export function storeSession(session: Session): void {
  localStorage.setItem('tearline.session', JSON.stringify(session));
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}
