import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from './AuthContext.jsx';

/**
 * Gate for authenticated-only routes. While the initial silent refresh is in
 * flight we render a lightweight loader (avoids a flash of the login screen on
 * reload). Unauthenticated users are redirected to /login, preserving the
 * attempted location so we can send them back after signing in.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
