'use strict';

/**
 * Loads environment variables from `.env`, validates them against a schema,
 * and exposes a single, typed, frozen `env` object to the rest of the app.
 *
 * Fail-fast: if a required variable is missing or malformed, the process
 * exits immediately with a descriptive error instead of failing later at
 * an arbitrary point at runtime.
 */

const path = require('path');

const dotenv = require('dotenv');
const Joi = require('joi');

// Load .env from the server root regardless of the current working directory.
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const schema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().port().default(8080),
  API_PREFIX: Joi.string().default('/api/v1'),
  CORS_ORIGINS: Joi.string().default('*'),

  // Database
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().port().default(5432),
  DB_NAME: Joi.string().required(),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().allow('').required(),
  DB_DIALECT: Joi.string().default('postgres'),
  DB_LOGGING: Joi.boolean().default(false),
  DB_POOL_MAX: Joi.number().default(10),
  DB_POOL_MIN: Joi.number().default(0),
  DB_POOL_IDLE: Joi.number().default(10000),
  DB_POOL_ACQUIRE: Joi.number().default(30000),
  DB_SSL: Joi.boolean().default(false),

  // Redis
  REDIS_URL: Joi.string().uri({ scheme: ['redis', 'rediss'] }).optional(),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  REDIS_DB: Joi.number().default(0),

  // Queue
  QUEUE_PREFIX: Joi.string().default('wacrm'),
  QUEUE_CONCURRENCY: Joi.number().default(5),

  // Auth
  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().min(16).required(),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  JWT_ISSUER: Joi.string().default('whatsapp-crm'),
  BCRYPT_SALT_ROUNDS: Joi.number().integer().min(10).max(15).default(12),
  REFRESH_COOKIE_NAME: Joi.string().default('refresh_token'),
  // Overrides the Secure cookie flag; when unset it defaults to `isProd`.
  COOKIE_SECURE: Joi.boolean().default(null),
  COOKIE_DOMAIN: Joi.string().allow('').default(''),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: Joi.number().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: Joi.number().default(100),
  // Tighter limit for sensitive auth endpoints (login/register/refresh).
  AUTH_RATE_LIMIT_MAX: Joi.number().default(10),

  // Mail (SMTP via Nodemailer). If MAIL_HOST is empty, a dev "json" transport
  // is used that logs emails instead of sending them.
  MAIL_HOST: Joi.string().allow('').default(''),
  MAIL_PORT: Joi.number().port().default(587),
  MAIL_SECURE: Joi.boolean().default(false),
  MAIL_USER: Joi.string().allow('').default(''),
  MAIL_PASSWORD: Joi.string().allow('').default(''),
  MAIL_FROM: Joi.string().default('WhatsApp CRM <no-reply@wacrm.local>'),

  // Email-verification OTP
  OTP_LENGTH: Joi.number().integer().min(4).max(10).default(6),
  OTP_EXPIRES_IN_MINUTES: Joi.number().integer().min(1).default(10),
  OTP_MAX_ATTEMPTS: Joi.number().integer().min(1).default(5),
  OTP_RESEND_COOLDOWN_SECONDS: Joi.number().integer().min(0).default(60),

  // Logging
  LOG_LEVEL: Joi.string()
    .valid('error', 'warn', 'info', 'http', 'debug')
    .default('info'),
  LOG_DIR: Joi.string().default('logs'),

  // WhatsApp provider (optional until integration)
  WHATSAPP_API_URL: Joi.string().allow('').default(''),
  WHATSAPP_API_TOKEN: Joi.string().allow('').default(''),
  WHATSAPP_PHONE_NUMBER_ID: Joi.string().allow('').default(''),
  WHATSAPP_VERIFY_TOKEN: Joi.string().allow('').default(''),
})
  .unknown(true)
  .prefs({ abortEarly: false, convert: true });

const { value, error } = schema.validate(process.env);

if (error) {
  const details = error.details.map((d) => `  • ${d.message}`).join('\n');
  // eslint-disable-next-line no-console
  console.error(`\n✖ Invalid environment configuration:\n${details}\n`);
  process.exit(1);
}

const env = Object.freeze({
  nodeEnv: value.NODE_ENV,
  isProd: value.NODE_ENV === 'production',
  isDev: value.NODE_ENV === 'development',
  isTest: value.NODE_ENV === 'test',

  port: value.PORT,
  apiPrefix: value.API_PREFIX,
  corsOrigins:
    value.CORS_ORIGINS === '*'
      ? '*'
      : value.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),

  db: {
    host: value.DB_HOST,
    port: value.DB_PORT,
    name: value.DB_NAME,
    user: value.DB_USER,
    password: value.DB_PASSWORD,
    dialect: value.DB_DIALECT,
    logging: value.DB_LOGGING,
    ssl: value.DB_SSL,
    pool: {
      max: value.DB_POOL_MAX,
      min: value.DB_POOL_MIN,
      idle: value.DB_POOL_IDLE,
      acquire: value.DB_POOL_ACQUIRE,
    },
  },

  redis: {
    url: value.REDIS_URL || null,
    host: value.REDIS_HOST,
    port: value.REDIS_PORT,
    password: value.REDIS_PASSWORD || undefined,
    db: value.REDIS_DB,
  },

  queue: {
    prefix: value.QUEUE_PREFIX,
    concurrency: value.QUEUE_CONCURRENCY,
  },

  jwt: {
    secret: value.JWT_SECRET,
    expiresIn: value.JWT_EXPIRES_IN,
    refreshSecret: value.JWT_REFRESH_SECRET,
    refreshExpiresIn: value.JWT_REFRESH_EXPIRES_IN,
    issuer: value.JWT_ISSUER,
  },

  security: {
    bcryptSaltRounds: value.BCRYPT_SALT_ROUNDS,
  },

  cookie: {
    refreshName: value.REFRESH_COOKIE_NAME,
    // Fall back to isProd when COOKIE_SECURE is left unset.
    secure:
      value.COOKIE_SECURE === null
        ? value.NODE_ENV === 'production'
        : value.COOKIE_SECURE,
    domain: value.COOKIE_DOMAIN || undefined,
  },

  rateLimit: {
    windowMs: value.RATE_LIMIT_WINDOW_MS,
    max: value.RATE_LIMIT_MAX,
    authMax: value.AUTH_RATE_LIMIT_MAX,
  },

  mail: {
    host: value.MAIL_HOST || null,
    port: value.MAIL_PORT,
    secure: value.MAIL_SECURE,
    user: value.MAIL_USER || undefined,
    password: value.MAIL_PASSWORD || undefined,
    from: value.MAIL_FROM,
  },

  otp: {
    length: value.OTP_LENGTH,
    expiresInMinutes: value.OTP_EXPIRES_IN_MINUTES,
    maxAttempts: value.OTP_MAX_ATTEMPTS,
    resendCooldownSeconds: value.OTP_RESEND_COOLDOWN_SECONDS,
  },

  log: {
    level: value.LOG_LEVEL,
    dir: value.LOG_DIR,
  },

  whatsapp: {
    apiUrl: value.WHATSAPP_API_URL,
    apiToken: value.WHATSAPP_API_TOKEN,
    phoneNumberId: value.WHATSAPP_PHONE_NUMBER_ID,
    verifyToken: value.WHATSAPP_VERIFY_TOKEN,
  },
});

module.exports = env;
