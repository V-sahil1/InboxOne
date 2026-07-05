'use strict';

const { StatusCodes } = require('http-status-codes');

/**
 * Standard success envelope so every endpoint returns a consistent shape:
 *   { success: true, message, data, meta }
 */
class ApiResponse {
  static send(res, { statusCode = StatusCodes.OK, message = 'OK', data = null, meta = undefined }) {
    const body = { success: true, message, data };
    if (meta !== undefined) body.meta = meta;
    return res.status(statusCode).json(body);
  }

  static ok(res, data, message = 'OK', meta) {
    return ApiResponse.send(res, { statusCode: StatusCodes.OK, message, data, meta });
  }

  static created(res, data, message = 'Created') {
    return ApiResponse.send(res, { statusCode: StatusCodes.CREATED, message, data });
  }

  static noContent(res) {
    return res.status(StatusCodes.NO_CONTENT).send();
  }
}

module.exports = ApiResponse;
