'use strict';

/**
 * Joi schemas for the auth endpoints, consumed by the `validate` middleware.
 * Validated + coerced values replace req.body (unknown keys stripped).
 */

const Joi = require('joi');

const { ROLES } = require('../constants');

// A single strong-password rule reused across schemas.
const password = Joi.string()
  .min(8)
  .max(128)
  .pattern(/[a-z]/, 'lowercase letter')
  .pattern(/[A-Z]/, 'uppercase letter')
  .pattern(/[0-9]/, 'digit')
  .messages({
    'string.pattern.name': 'Password must contain at least one {#name}',
    'string.min': 'Password must be at least 8 characters',
    'string.max': 'Password must be at most 128 characters',
  });

const email = Joi.string().email().max(160).lowercase().trim();

const register = {
  body: Joi.object({
    name: Joi.string().trim().min(1).max(120).required(),
    email: email.required(),
    password: password.required(),
    // Role is optional; only admins can meaningfully set it (enforced in the
    // route/controller). Accept it here so the schema is explicit.
    role: Joi.string().valid(...Object.values(ROLES)),
  }),
};

const login = {
  body: Joi.object({
    email: email.required(),
    password: Joi.string().max(128).required(),
  }),
};

const verifyEmail = {
  body: Joi.object({
    email: email.required(),
    // Numeric OTP (length is enforced server-side by the hash comparison).
    code: Joi.string()
      .pattern(/^\d{4,10}$/)
      .required()
      .messages({ 'string.pattern.base': 'Enter the numeric code from your email' }),
  }),
};

const resendOtp = {
  body: Joi.object({
    email: email.required(),
  }),
};

const refresh = {
  body: Joi.object({
    // Optional: the refresh token is normally read from the httpOnly cookie,
    // but non-browser clients may send it in the body.
    refreshToken: Joi.string(),
  }),
};

const logout = refresh;

const changePassword = {
  body: Joi.object({
    currentPassword: Joi.string().max(128).required(),
    newPassword: password.required().invalid(Joi.ref('currentPassword')).messages({
      'any.invalid': 'New password must be different from the current password',
    }),
  }),
};

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  refresh,
  logout,
  changePassword,
};
