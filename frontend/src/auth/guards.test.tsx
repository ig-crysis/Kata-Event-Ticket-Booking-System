import { act, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

import { adminSession, storeSession, userSession } from '../test/sessions';
import { ToastProvider } from '../toast/ToastProvider';
import { AuthProvider } from './AuthProvider';
import { AdminRoute, ProtectedRoute } from './guards';
import { clearSession, expireSession } from './session';

function LoginPage() {
  const state = useLocation().state as { from?: { pathname: string; search: string } } | null;
  return <p>Login page, came from {state?.from && state.from.pathname + state.from.search}</p>;
}

function renderAt(path: string) {
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/" element={<p>Events page</p>} />
                <Route path="/bookings" element={<p>Bookings page</p>} />
              </Route>
              <Route element={<AdminRoute />}>
                <Route path="/admin" element={<p>Admin page</p>} />
              </Route>
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </StrictMode>,
  );
}

describe('ProtectedRoute', () => {
  it('shows the page to a logged-in user', () => {
    storeSession(userSession);
    renderAt('/bookings');

    expect(screen.getByText('Bookings page')).toBeInTheDocument();
  });

  it('sends visitors to the login page, which learns where they wanted to go', () => {
    renderAt('/bookings?page=2');

    expect(screen.getByText('Login page, came from /bookings?page=2')).toBeInTheDocument();
    expect(screen.queryByText('Bookings page')).not.toBeInTheDocument();
  });

  it.each([
    ['logs out', clearSession],
    ['has an expired session', () => expireSession(userSession.token)],
  ])('leaves the page when the user %s', (_description, endSession) => {
    storeSession(userSession);
    renderAt('/bookings');

    act(endSession);

    expect(screen.getByText(/^Login page/)).toBeInTheDocument();
  });
});

describe('AdminRoute', () => {
  it('shows the page to an admin', () => {
    storeSession(adminSession);
    renderAt('/admin');

    expect(screen.getByText('Admin page')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('sends other users to the events and says why, once', () => {
    storeSession(userSession);
    renderAt('/admin');

    expect(screen.getByText('Events page')).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'You are not allowed to open that page. It is for admins only.',
    );
  });

  it('sends visitors to the login page', () => {
    renderAt('/admin');

    expect(screen.getByText('Login page, came from /admin')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
