'use strict';

const rateLimit = require('express-rate-limit');

const env = require('../config/env');

/**
 * Default API rate limiter. Tighter, purpose-specific limiters (e.g. for auth
 * endpoints) can be created by calling `rateLimit` directly with overrides.
 */
const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    code: 'RATE_LIMITED',
  },
});

/**
 * Tighter limiter for sensitive auth endpoints (login / register / refresh)
 * to blunt credential-stuffing and brute-force attempts.
 */
const authLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    code: 'RATE_LIMITED',
  },
});

module.exports = { apiLimiter, authLimiter };
