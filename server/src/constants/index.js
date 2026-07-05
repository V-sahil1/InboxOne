'use strict';

/**
 * Shared, app-wide constants. Domain enums (message status, channel types,
 * etc.) will be added here as features are built, keeping magic strings out
 * of the codebase.
 */

const ROLES = Object.freeze({
  ADMIN: 'admin',
  AGENT: 'agent',
});

// JWT `type` claim — guards against a refresh token being used as an access
// token (and vice-versa) even when signed with the correct secret.
const TOKEN_TYPES = Object.freeze({
  ACCESS: 'access',
  REFRESH: 'refresh',
});

// OTP purposes (kept generic so the same table can back password-reset / 2FA).
const OTP_TYPES = Object.freeze({
  EMAIL_VERIFICATION: 'email_verification',
});

// Machine-readable auth error codes surfaced to clients (ApiError.code).
const AUTH_ERRORS = Object.freeze({
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  TOKEN_MISSING: 'TOKEN_MISSING',
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  REFRESH_INVALID: 'REFRESH_INVALID',
  REFRESH_REUSED: 'REFRESH_REUSED',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  FORBIDDEN: 'FORBIDDEN',
  // Email verification / OTP
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  EMAIL_ALREADY_VERIFIED: 'EMAIL_ALREADY_VERIFIED',
  OTP_INVALID: 'OTP_INVALID',
  OTP_EXPIRED: 'OTP_EXPIRED',
  OTP_MAX_ATTEMPTS: 'OTP_MAX_ATTEMPTS',
  OTP_COOLDOWN: 'OTP_COOLDOWN',
});

const SOCKET_EVENTS = Object.freeze({
  // Reserved for future realtime events, e.g.:
  // MESSAGE_NEW: 'message:new',
  // CONVERSATION_UPDATED: 'conversation:updated',
});

module.exports = { ROLES, TOKEN_TYPES, OTP_TYPES, AUTH_ERRORS, SOCKET_EVENTS };
