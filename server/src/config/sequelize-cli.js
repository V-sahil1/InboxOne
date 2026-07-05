'use strict';

/**
 * Configuration consumed by `sequelize-cli` (see `.sequelizerc`).
 *
 * The CLI expects a plain object keyed by environment. We reuse the same
 * validated `env` module so migrations run against the exact same database
 * settings as the application.
 */

const env = require('./env');

const base = {
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,
  dialect: env.db.dialect,
  logging: false,
  dialectOptions: env.db.ssl
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {},
  define: {
    underscored: true,
    timestamps: true,
  },
};

module.exports = {
  development: base,
  test: base,
  production: base,
};
