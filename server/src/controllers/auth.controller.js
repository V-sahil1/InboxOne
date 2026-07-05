'use strict';

/**
 * Auth HTTP controllers. Thin layer over auth.service: parse the request,
 * manage the refresh-token cookie, and shape the response envelope.
 *
 * Token delivery:
 *   - Access token → response body (client keeps it in memory).
 *   - Refresh token → httpOnly, Secure, SameSite cookie scoped to the auth
 *     path, AND returned in the body for non-browser clients. The refresh /
 *     logout handlers accept it from either the cookie or the body.
 */

const env = require('../config/env');
const authService = require('../services/auth.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const REFRESH_COOKIE = env.cookie.refreshName;
// Scope the cookie to the auth routes so it isn't sent on every API call.
const REFRESH_COOKIE_PATH = `${env.apiPrefix}/auth`;

function refreshCookieOptions(expiresAt) {
  return {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: 'strict',
    path: REFRESH_COOKIE_PATH,
    domain: env.cookie.domain,
    expires: expiresAt,
  };
}

function setRefreshCookie(res, token, expiresAt) {
  res.cookie(REFRESH_COOKIE, token, refreshCookieOptions(expiresAt));
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: 'strict',
    path: REFRESH_COOKIE_PATH,
    domain: env.cookie.domain,
  });
}

function readRefreshToken(req) {
  return req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken || null;
}

function requestContext(req) {
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
}

function authPayload({ user, accessToken, refreshToken }) {
  return { user, accessToken, refreshToken, tokenType: 'Bearer' };
}

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body, requestContext(req));
  // No tokens yet — the account must verify its email first.
  return ApiResponse.created(
    res,
    { user: result.user, verificationRequired: true },
    'Account created. Check your email for a verification code.',
  );
});

const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmail(req.body, requestContext(req));
  setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
  return ApiResponse.ok(res, authPayload(result), 'Email verified');
});

const resendOtp = asyncHandler(async (req, res) => {
  await authService.resendEmailVerificationOtp(req.body, requestContext(req));
  return ApiResponse.ok(res, null, 'Verification code sent');
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body, requestContext(req));
  setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
  return ApiResponse.ok(res, authPayload(result), 'Logged in');
});

const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refresh(readRefreshToken(req), requestContext(req));
  setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
  return ApiResponse.ok(res, authPayload(result), 'Token refreshed');
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(readRefreshToken(req));
  clearRefreshCookie(res);
  return ApiResponse.ok(res, null, 'Logged out');
});

const logoutAll = asyncHandler(async (req, res) => {
  const revoked = await authService.logoutAll(req.user.id);
  clearRefreshCookie(res);
  return ApiResponse.ok(res, { revoked }, 'Logged out of all sessions');
});

const me = asyncHandler(async (req, res) => {
  return ApiResponse.ok(res, { user: authService.toPublicUser(req.user) });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(
    req.user.id,
    req.body.currentPassword,
    req.body.newPassword,
  );
  // All refresh tokens were revoked; clear this device's cookie too.
  clearRefreshCookie(res);
  return ApiResponse.ok(res, null, 'Password changed; please log in again');
});

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  refresh,
  logout,
  logoutAll,
  me,
  changePassword,
};
