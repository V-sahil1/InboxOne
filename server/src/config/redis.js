'use strict';

/**
 * Redis connection factory (ioredis).
 *
 * BullMQ requires connections created with `maxRetriesPerRequest: null`,
 * so we expose a factory (`createRedisClient`) plus a shared general-purpose
 * client for caching / pub-sub use.
 */

const IORedis = require('ioredis');

const env = require('./env');
const logger = require('./logger');

/**
 * @param {object} [overrides] - ioredis options to merge in.
 * @returns {import('ioredis').Redis}
 */
function createRedisClient(overrides = {}) {
  const options = env.redis.url
    ? { ...overrides }
    : {
        host: env.redis.host,
        port: env.redis.port,
        password: env.redis.password,
        db: env.redis.db,
        ...overrides,
      };

  const client = env.redis.url
    ? new IORedis(env.redis.url, options)
    : new IORedis(options);

  client.on('error', (err) => logger.error(`Redis error: ${err.message}`));
  client.on('connect', () => logger.debug('Redis client connecting…'));

  return client;
}

// Shared client for app-level caching / pub-sub.
const redis = createRedisClient({ lazyConnect: false });

/**
 * Connection options tuned for BullMQ. BullMQ manages its own connection
 * lifecycle, so it takes options (not a live client) or a client created
 * with `maxRetriesPerRequest: null`.
 */
const bullConnection = env.redis.url
  ? env.redis.url
  : {
      host: env.redis.host,
      port: env.redis.port,
      password: env.redis.password,
      db: env.redis.db,
      maxRetriesPerRequest: null,
    };

async function connectRedis() {
  await redis.ping();
  logger.info('✔ Redis connection established');
  return redis;
}

async function disconnectRedis() {
  await redis.quit();
  logger.info('Redis connection closed');
}

module.exports = {
  redis,
  createRedisClient,
  bullConnection,
  connectRedis,
  disconnectRedis,
};
