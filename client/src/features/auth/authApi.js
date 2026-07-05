import apiClient from '@/lib/apiClient.js';

/**
 * Thin wrappers over the backend auth endpoints. Each returns the `data`
 * payload from the server's `{ success, message, data }` envelope.
 *
 * Access tokens live in memory; the refresh token is an httpOnly cookie the
 * browser sends automatically (apiClient has `withCredentials`).
 */

function unwrap(response) {
  return response.data?.data;
}

export async function register(payload) {
  const res = await apiClient.post('/auth/register', payload);
  return unwrap(res); // { user, accessToken, refreshToken, tokenType }
}

/** Confirm the email OTP → verifies the account and returns a token pair. */
export async function verifyEmail(payload) {
  const res = await apiClient.post('/auth/verify-email', payload);
  return unwrap(res); // { user, accessToken, refreshToken, tokenType }
}

/** Re-send the email-verification OTP. */
export async function resendOtp(email) {
  await apiClient.post('/auth/resend-otp', { email });
}

export async function login(payload) {
  const res = await apiClient.post('/auth/login', payload);
  return unwrap(res);
}

/**
 * Exchange the refresh cookie for a fresh token pair. Used to bootstrap the
 * session on app load. `_skipAuthRefresh` short-circuits the interceptor so a
 * missing/expired cookie surfaces as a normal rejection instead of looping.
 */
export async function refresh() {
  const res = await apiClient.post('/auth/refresh', {}, { _retry: true });
  return unwrap(res);
}

export async function logout() {
  await apiClient.post('/auth/logout');
}

export async function logoutAll() {
  await apiClient.post('/auth/logout-all');
}

export async function getMe() {
  const res = await apiClient.get('/auth/me');
  return unwrap(res)?.user;
}

export async function changePassword(payload) {
  await apiClient.post('/auth/change-password', payload);
}
