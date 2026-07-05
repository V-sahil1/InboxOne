'use strict';

/**
 * Sequelize instance used by the application at runtime.
 *
 * NOTE: The Sequelize *CLI* (migrations / seeders) reads its config from
 * `src/config/sequelize-cli.js` instead — both are derived from the same
 * validated `env`, so they stay in sync.
 */

const { Sequelize } = require('sequelize');

const env = require('./env');
const logger = require('./logger');

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  logging: env.db.logging ? (msg) => logger.debug(msg) : false,
  pool: {
    max: env.db.pool.max,
    min: env.db.pool.min,
    idle: env.db.pool.idle,
    acquire: env.db.pool.acquire,
  },
  dialectOptions: env.db.ssl
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {},
  define: {
    underscored: true, // snake_case columns
    timestamps: true, // created_at / updated_at
    freezeTableName: false,
  },
});

/**
 * Verify the connection is reachable. Call this during startup.
 */
async function connectDatabase() {
  await sequelize.authenticate();
  logger.info('✔ PostgreSQL connection established');
  return sequelize;
}

/**
 * Gracefully close the pool. Call this during shutdown.
 */
async function disconnectDatabase() {
  await sequelize.close();
  logger.info('PostgreSQL connection closed');
}

module.exports = { sequelize, connectDatabase, disconnectDatabase };
