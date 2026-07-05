'use strict';

/**
 * Stateless JWT helpers for signing and verifying access + refresh tokens,
 * plus a hashing helper for at-rest refresh-token storage.
 *
 * Access tokens are short-lived and self-contained (never stored server-side).
 * Refresh tokens carry a unique `jti` so the matching DB row can be located,
 * rotated, and revoked — see auth.service.js.
 */

const crypto = require('crypto');

const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const env = require('../config/env');
const { TOKEN_TYPES } = require('../constants');

/**
 * Sign a short-lived access token for a user.
 * @param {{ id: string, role: string }} user
 * @returns {string}
 */
function signAccessToken(user) {
  return jwt.sign({ type: TOKEN_TYPES.ACCESS, role: user.role }, env.jwt.secret, {
    subject: String(user.id),
    issuer: env.jwt.issuer,
    expiresIn: env.jwt.expiresIn,
  });
}

/**
 * Sign a refresh token with a fresh `jti`.
 * @param {{ id: string }} user
 * @returns {{ token: string, jti: string, expiresAt: Date }}
 */
function signRefreshToken(user) {
  const jti = uuidv4();
  const token = jwt.sign({ type: TOKEN_TYPES.REFRESH }, env.jwt.refreshSecret, {
    subject: String(user.id),
    issuer: env.jwt.issuer,
    jwtid: jti,
    expiresIn: env.jwt.refreshExpiresIn,
  });
  // Read the `exp` back from the signed token so DB expiry matches the JWT.
  const { exp } = jwt.decode(token);
  return { token, jti, expiresAt: new Date(exp * 1000) };
}

/**
 * Verify an access token. Throws jsonwebtoken errors (TokenExpiredError,
 * JsonWebTokenError) on failure — callers map these to ApiError.
 * @param {string} token
 * @returns {object} decoded payload
 */
function verifyAccessToken(token) {
  return jwt.verify(token, env.jwt.secret, { issuer: env.jwt.issuer });
}

/**
 * Verify a refresh token's signature/expiry. Throws on failure.
 * @param {string} token
 * @returns {object} decoded payload
 */
function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwt.refreshSecret, { issuer: env.jwt.issuer });
}

/**
 * SHA-256 hash used to store a refresh token at rest.
 * @param {string} token
 * @returns {string} hex digest
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
};
