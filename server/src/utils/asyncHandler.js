'use strict';

/**
 * Wraps an async route handler so rejected promises are forwarded to Express'
 * error middleware instead of crashing the process with an unhandled rejection.
 *
 *   router.get('/', asyncHandler(async (req, res) => { ... }));
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
