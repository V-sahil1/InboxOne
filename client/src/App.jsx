import { Routes, Route, Navigate } from 'react-router-dom';

import LoginPage from './features/auth/LoginPage.jsx';
import ProtectedRoute from './features/auth/ProtectedRoute.jsx';
import RegisterPage from './features/auth/RegisterPage.jsx';
import VerifyEmailPage from './features/auth/VerifyEmailPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

/**
 * Root component + route table. Public auth routes plus protected app routes.
 * Feature routes (conversations, contacts, …) get added under ProtectedRoute.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      {/* Authenticated */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<div className="p-8">404 — Not found</div>} />
    </Routes>
  );
}
