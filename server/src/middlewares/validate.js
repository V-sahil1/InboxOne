'use strict';

/**
 * Request validation middleware factory using Joi.
 *
 *   const schema = { body: Joi.object({ ... }), query: Joi.object({ ... }) };
 *   router.post('/', validate(schema), controller.create);
 *
 * Validated + coerced values replace `req.body/query/params`. Validation
 * failures are forwarded to the global error handler (see errorHandler.js).
 */
const PARTS = ['params', 'query', 'body'];

const validate = (schema) => (req, _res, next) => {
  for (const part of PARTS) {
    if (!schema[part]) continue;

    const { value, error } = schema[part].validate(req[part], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) return next(error); // errorHandler recognizes err.isJoi
    req[part] = value;
  }
  next();
};

module.exports = validate;
