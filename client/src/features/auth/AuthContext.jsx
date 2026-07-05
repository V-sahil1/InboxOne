import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  setAccessToken,
  clearAccessToken,
  setSessionExpiredHandler,
} from '@/lib/tokenStore.js';
import { disconnectSocket } from '@/lib/socket.js';

import * as authApi from './authApi.js';

const AuthContext = createContext(null);

/**
 * Provides auth state (current user + status) and actions (login, register,
 * logout) to the app. On mount it tries a silent refresh using the httpOnly
 * cookie so a page reload keeps the user signed in without exposing tokens.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // 'loading' | 'authenticated' | 'unauthenticated'
  const [status, setStatus] = useState('loading');

  const applySession = useCallback((data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
  }, []);

  const clearSession = useCallback(() => {
    clearAccessToken();
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  useEffect(() => {
    // If the access token silently refreshes but the refresh cookie later
    // dies, the interceptor calls this to drop us back to the login screen.
    setSessionExpiredHandler(() => {
      setUser(null);
      setStatus('unauthenticated');
      disconnectSocket();
    });

    let active = true;
    (async () => {
      try {
        const data = await authApi.refresh();
        if (active) applySession(data);
      } catch {
        if (active) clearSession();
      }
    })();

    return () => {
      active = false;
    };
  }, [applySession, clearSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await authApi.login(credentials);
      applySession(data);
      return data.user;
    },
    [applySession],
  );

  // Register no longer establishes a session — the account must verify its
  // email first. Returns { user, verificationRequired } so the caller can
  // route to the OTP screen.
  const register = useCallback(async (payload) => {
    return authApi.register(payload);
  }, []);

  // Confirm the email OTP → this is what actually logs the new user in.
  const verifyEmail = useCallback(
    async ({ email, code }) => {
      const data = await authApi.verifyEmail({ email, code });
      applySession(data);
      return data.user;
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
      disconnectSocket();
    }
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      isLoading: status === 'loading',
      login,
      register,
      verifyEmail,
      logout,
    }),
    [user, status, login, register, verifyEmail, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an <AuthProvider>');
  }
  return ctx;
}
