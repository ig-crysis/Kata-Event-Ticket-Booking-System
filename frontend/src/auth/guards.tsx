import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { useToast } from '../toast/toastContext';
import { useAuth } from './authContext';

/** Lets only logged-in users see the routes inside it. */
export function ProtectedRoute() {
  const { user } = useAuth();
  return user ? <Outlet /> : <ToLogin />;
}

/** Lets only admins see the routes inside it. */
export function AdminRoute() {
  const { user, isAdmin } = useAuth();
  if (!user) return <ToLogin />;
  return isAdmin ? <Outlet /> : <NotAllowed />;
}

/** The login page finds the page to return to in the location state. */
function ToLogin() {
  const location = useLocation();
  return <Navigate to="/login" replace state={{ from: location }} />;
}

function NotAllowed() {
  const showToast = useToast();
  useEffect(() => {
    showToast('You are not allowed to open that page. It is for admins only.', 'error');
  }, [showToast]);
  return <Navigate to="/" replace />;
}
