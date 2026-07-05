'use strict';

const morgan = require('morgan');

const env = require('../config/env');
const logger = require('../config/logger');

/**
 * HTTP request logging via Morgan, piped into Winston.
 * Compact `dev` format locally; structured `combined` in production.
 */
const format = env.isProd ? 'combined' : 'dev';

const requestLogger = morgan(format, {
  stream: logger.stream,
  skip: (req) => req.originalUrl === '/health' || req.originalUrl === '/healthz',
});

module.exports = requestLogger;
