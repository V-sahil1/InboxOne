'use strict';

const { StatusCodes, ReasonPhrases } = require('http-status-codes');
const { BaseError, ValidationError, UniqueConstraintError } = require('sequelize');

const env = require('../config/env');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');

/**
 * Normalizes known error types (ApiError, Joi, Sequelize) into a consistent
 * `{ statusCode, message, code, details }` shape.
 */
function normalize(err) {
  if (err instanceof ApiError) {
    return {
      statusCode: err.statusCode,
      message: err.message,
      code: err.code,
      details: err.details,
      isOperational: err.isOperational,
    };
  }

  // Joi validation error (from a validate middleware)
  if (err.isJoi) {
    return {
      statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.details?.map((d) => ({ field: d.path?.join('.'), message: d.message })),
      isOperational: true,
    };
  }

  // Sequelize errors
  if (err instanceof UniqueConstraintError) {
    return {
      statusCode: StatusCodes.CONFLICT,
      message: 'Resource already exists',
      code: 'UNIQUE_CONSTRAINT',
      details: err.errors?.map((e) => ({ field: e.path, message: e.message })),
      isOperational: true,
    };
  }
  if (err instanceof ValidationError) {
    return {
      statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
      message: 'Validation failed',
      code: 'DB_VALIDATION_ERROR',
      details: err.errors?.map((e) => ({ field: e.path, message: e.message })),
      isOperational: true,
    };
  }
  if (err instanceof BaseError) {
    return {
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      message: 'Database error',
      code: 'DB_ERROR',
      details: null,
      isOperational: false,
    };
  }

  // Body-parser JSON syntax error
  if (err.type === 'entity.parse.failed') {
    return {
      statusCode: StatusCodes.BAD_REQUEST,
      message: 'Malformed JSON in request body',
      code: 'MALFORMED_JSON',
      details: null,
      isOperational: true,
    };
  }

  // Unknown / programmer error
  return {
    statusCode: err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR,
    message: err.message || ReasonPhrases.INTERNAL_SERVER_ERROR,
    code: err.code || 'INTERNAL_ERROR',
    details: null,
    isOperational: false,
  };
}

/**
 * Global error handler. MUST be registered last, with four arguments.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  const normalized = normalize(err);
  const { statusCode, message, code, details, isOperational } = normalized;

  // Log server errors with stack; log client errors quietly.
  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} → ${statusCode} ${message}`, {
      stack: err.stack,
      code,
    });
  } else {
    logger.warn(`${req.method} ${req.originalUrl} → ${statusCode} ${message}`);
  }

  const body = {
    success: false,
    message:
      statusCode >= 500 && env.isProd && !isOperational
        ? 'Something went wrong' // hide internals in production
        : message,
    code,
  };

  if (details) body.details = details;
  if (!env.isProd && statusCode >= 500) body.stack = err.stack;

  res.status(statusCode).json(body);
}

module.exports = errorHandler;
