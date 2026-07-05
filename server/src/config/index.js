'use strict';

/**
 * Barrel export for the config layer so callers can do:
 *   const { env, logger } = require('../config');
 */

const { connectDatabase, disconnectDatabase, sequelize } = require('./database');
const env = require('./env');
const logger = require('./logger');
const {
  redis,
  createRedisClient,
  bullConnection,
  connectRedis,
  disconnectRedis,
} = require('./redis');

module.exports = {
  env,
  logger,
  sequelize,
  connectDatabase,
  disconnectDatabase,
  redis,
  createRedisClient,
  bullConnection,
  connectRedis,
  disconnectRedis,
};
