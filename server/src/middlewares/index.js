'use strict';

const authenticate = require('./authenticate');
const authorize = require('./authorize');
const errorHandler = require('./errorHandler');
const notFound = require('./notFound');
const { apiLimiter, authLimiter } = require('./rateLimiter');
const requestLogger = require('./requestLogger');
const validate = require('./validate');

module.exports = {
  authenticate,
  authorize,
  errorHandler,
  notFound,
  apiLimiter,
  authLimiter,
  requestLogger,
  validate,
};
