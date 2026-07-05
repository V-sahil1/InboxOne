'use strict';

/**
 * Role-based authorization middleware factory. Must run after `authenticate`.
 *
 *   router.delete('/:id', authenticate, authorize(ROLES.ADMIN), handler);
 *
 * With no roles specified it only requires an authenticated user.
 */

const { AUTH_ERRORS } = require('../constants');
const ApiError = require('../utils/ApiError');

const authorize =
  (...allowedRoles) =>
  (req, _res, next) => {
    if (!req.user) {
      // Programmer error: authorize() used without authenticate() first.
      return next(
        ApiError.unauthorized('Authentication required', {
          code: AUTH_ERRORS.TOKEN_MISSING,
        }),
      );
    }

    if (allowedRoles.length && !allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden('You do not have permission to perform this action', {
          code: AUTH_ERRORS.FORBIDDEN,
        }),
      );
    }

    return next();
  };

module.exports = authorize;
