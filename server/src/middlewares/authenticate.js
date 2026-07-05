'use strict';

/**
 * Access-token authentication middleware.
 *
 * Reads a `Bearer` token from the Authorization header, verifies it, loads the
 * user, and attaches `req.user` (a safe User instance, no password hash) plus
 * `req.token` (the decoded payload). Failures are forwarded to the global
 * error handler as 401s with a specific `code` so clients can distinguish an
 * expired token (refresh) from an invalid one (re-login).
 */

const { TokenExpiredError } = require('jsonwebtoken');

const { TOKEN_TYPES, AUTH_ERRORS } = require('../constants');
const db = require('../models');
const tokenService = require('../services/token.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const { User } = db;

function extractBearer(req) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token.trim();
}

const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractBearer(req);
  if (!token) {
    throw ApiError.unauthorized('Authentication token is required', {
      code: AUTH_ERRORS.TOKEN_MISSING,
    });
  }

  let payload;
  try {
    payload = tokenService.verifyAccessToken(token);
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      throw ApiError.unauthorized('Access token has expired', {
        code: AUTH_ERRORS.TOKEN_EXPIRED,
      });
    }
    throw ApiError.unauthorized('Invalid access token', {
      code: AUTH_ERRORS.TOKEN_INVALID,
    });
  }

  if (payload.type !== TOKEN_TYPES.ACCESS) {
    throw ApiError.unauthorized('Invalid access token', {
      code: AUTH_ERRORS.TOKEN_INVALID,
    });
  }

  const user = await User.findByPk(payload.sub);
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('Account is no longer active', {
      code: AUTH_ERRORS.ACCOUNT_DISABLED,
    });
  }

  req.user = user;
  req.token = payload;
  next();
});

module.exports = authenticate;
