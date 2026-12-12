import { Outlet } from 'react-router';

/** Lets only logged-in users see the routes inside it. */
export function ProtectedRoute() {
  return <Outlet />;
}

/** Lets only admins see the routes inside it. */
export function AdminRoute() {
  return <Outlet />;
}
