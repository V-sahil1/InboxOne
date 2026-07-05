'use strict';

const { StatusCodes, ReasonPhrases } = require('http-status-codes');

/**
 * Operational error with an attached HTTP status code.
 *
 * `isOperational = true` marks errors we anticipated and can safely report to
 * the client. Unexpected/programmer errors are left un-flagged so the global
 * handler can hide their details in production.
 */
class ApiError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {object} [options]
   * @param {Array}  [options.details]      - field-level validation details
   * @param {string} [options.code]         - machine-readable error code
   * @param {boolean}[options.isOperational]
   */
  constructor(statusCode, message, { details = null, code = null, isOperational = true } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(msg = ReasonPhrases.BAD_REQUEST, opts) {
    return new ApiError(StatusCodes.BAD_REQUEST, msg, opts);
  }

  static unauthorized(msg = ReasonPhrases.UNAUTHORIZED, opts) {
    return new ApiError(StatusCodes.UNAUTHORIZED, msg, opts);
  }

  static forbidden(msg = ReasonPhrases.FORBIDDEN, opts) {
    return new ApiError(StatusCodes.FORBIDDEN, msg, opts);
  }

  static notFound(msg = ReasonPhrases.NOT_FOUND, opts) {
    return new ApiError(StatusCodes.NOT_FOUND, msg, opts);
  }

  static conflict(msg = ReasonPhrases.CONFLICT, opts) {
    return new ApiError(StatusCodes.CONFLICT, msg, opts);
  }

  static unprocessable(msg = ReasonPhrases.UNPROCESSABLE_ENTITY, opts) {
    return new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, msg, opts);
  }

  static tooManyRequests(msg = ReasonPhrases.TOO_MANY_REQUESTS, opts) {
    return new ApiError(StatusCodes.TOO_MANY_REQUESTS, msg, opts);
  }

  static internal(msg = ReasonPhrases.INTERNAL_SERVER_ERROR, opts) {
    return new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, msg, {
      isOperational: false,
      ...opts,
    });
  }
}

module.exports = ApiError;
