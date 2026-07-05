'use strict';

/**
 * Centralized Winston logger.
 *
 * - Pretty, colorized output in development.
 * - Structured JSON + rotating daily files in production.
 * - A `stream` is exposed so Morgan can pipe HTTP logs through Winston.
 */

const path = require('path');

const winston = require('winston');
require('winston-daily-rotate-file');

const env = require('./env');

const { combine, timestamp, printf, colorize, errors, json, splat } = winston.format;

const devFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  splat(),
  printf(({ level, message, timestamp: ts, stack, ...meta }) => {
    const metaKeys = Object.keys(meta);
    const metaStr = metaKeys.length ? ` ${JSON.stringify(meta)}` : '';
    return `${ts} ${level}: ${stack || message}${metaStr}`;
  }),
);

const prodFormat = combine(timestamp(), errors({ stack: true }), splat(), json());

const transports = [new winston.transports.Console()];

if (env.isProd) {
  transports.push(
    new winston.transports.DailyRotateFile({
      dirname: env.log.dir,
      filename: 'app-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '14d',
      level: 'info',
    }),
    new winston.transports.DailyRotateFile({
      dirname: env.log.dir,
      filename: 'error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '30d',
      level: 'error',
    }),
  );
}

const logger = winston.createLogger({
  level: env.log.level,
  format: env.isProd ? prodFormat : devFormat,
  defaultMeta: { service: 'whatsapp-crm-api' },
  transports,
  exitOnError: false,
});

// Morgan → Winston bridge (see middlewares/requestLogger.js)
logger.stream = {
  write: (message) => logger.http(message.trim()),
};

module.exports = logger;
