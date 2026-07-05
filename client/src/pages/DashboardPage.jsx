import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/AuthContext.jsx';

/**
 * Authenticated landing page. Shows the current user and a working logout,
 * demonstrating the wired-up auth session. Replace with the real dashboard
 * once features are built.
 */
export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white shadow">
            W
          </div>
          <span className="text-lg font-bold text-brand-teal">WhatsApp CRM</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">
            {user?.name}
            {user?.role && (
              <span className="ml-2 rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand-teal">
                {user.role}
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="flex flex-col items-center justify-center gap-3 py-24">
        <h1 className="text-3xl font-bold text-brand-teal">
          Welcome{user?.name ? `, ${user.name.split(' ')[0]}` : ''}!
        </h1>
        <p className="text-gray-500">
          You are signed in. Start building features on top of this session.
        </p>
      </main>
    </div>
  );
}
