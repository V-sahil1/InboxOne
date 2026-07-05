'use strict';

/**
 * OTP issuance + verification for email verification (and future OTP flows).
 *
 *   issueEmailVerificationOtp(user, ctx) → generates a code, invalidates any
 *       prior active codes, stores a hash, and emails the code. Enforces a
 *       resend cooldown.
 *   verifyOtp(user, type, code) → checks the latest active code, tracking
 *       attempts and expiry. Consumes it on success.
 */

const crypto = require('crypto');

const env = require('../config/env');
const { OTP_TYPES, AUTH_ERRORS } = require('../constants');
const db = require('../models');
const ApiError = require('../utils/ApiError');

const mailService = require('./mail.service');
const tokenService = require('./token.service');

const { Otp } = db;

/** Generate a numeric OTP of the configured length (crypto-strong). */
function generateCode() {
  const max = 10 ** env.otp.length;
  return String(crypto.randomInt(0, max)).padStart(env.otp.length, '0');
}

function expiryDate() {
  return new Date(Date.now() + env.otp.expiresInMinutes * 60 * 1000);
}

/**
 * Create a new OTP row for a user/type (invalidating older active ones) and
 * return the raw code. Enforces the resend cooldown.
 */
async function createOtp(user, type, context = {}) {
  const latest = await Otp.findOne({
    where: { userId: user.id, type },
    order: [['createdAt', 'DESC']],
  });

  if (latest && !latest.consumedAt) {
    const ageSeconds = (Date.now() - new Date(latest.createdAt).getTime()) / 1000;
    const remaining = Math.ceil(env.otp.resendCooldownSeconds - ageSeconds);
    if (remaining > 0) {
      throw ApiError.tooManyRequests(
        `Please wait ${remaining}s before requesting another code`,
        { code: AUTH_ERRORS.OTP_COOLDOWN, details: [{ retryAfter: remaining }] },
      );
    }
  }

  // Invalidate any still-active codes of this type.
  await Otp.update(
    { consumedAt: new Date() },
    { where: { userId: user.id, type, consumedAt: null } },
  );

  const code = generateCode();
  await Otp.create({
    userId: user.id,
    type,
    codeHash: tokenService.hashToken(code),
    expiresAt: expiryDate(),
    createdByIp: context.ip || null,
  });

  return code;
}

/**
 * Verify a submitted code against the latest active OTP.
 * Consumes it on success. Throws ApiError on any failure.
 */
async function verifyOtp(user, type, code) {
  const otp = await Otp.findOne({
    where: { userId: user.id, type, consumedAt: null },
    order: [['createdAt', 'DESC']],
  });

  if (!otp) {
    throw ApiError.badRequest('No active verification code. Request a new one.', {
      code: AUTH_ERRORS.OTP_INVALID,
    });
  }

  if (otp.expiresAt.getTime() <= Date.now()) {
    throw ApiError.badRequest('Verification code has expired. Request a new one.', {
      code: AUTH_ERRORS.OTP_EXPIRED,
    });
  }

  if (otp.attempts >= env.otp.maxAttempts) {
    // Burn it so a fresh code must be requested.
    otp.consumedAt = new Date();
    await otp.save();
    throw ApiError.tooManyRequests('Too many incorrect attempts. Request a new code.', {
      code: AUTH_ERRORS.OTP_MAX_ATTEMPTS,
    });
  }

  const matches = otp.codeHash === tokenService.hashToken(String(code));
  if (!matches) {
    otp.attempts += 1;
    // Burn the code once the final allowed attempt is used up.
    if (otp.attempts >= env.otp.maxAttempts) {
      otp.consumedAt = new Date();
      await otp.save();
      throw ApiError.tooManyRequests('Too many incorrect attempts. Request a new code.', {
        code: AUTH_ERRORS.OTP_MAX_ATTEMPTS,
      });
    }
    await otp.save();
    const remaining = env.otp.maxAttempts - otp.attempts;
    throw ApiError.badRequest(
      `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
      { code: AUTH_ERRORS.OTP_INVALID, details: [{ attemptsRemaining: remaining }] },
    );
  }

  otp.consumedAt = new Date();
  await otp.save();
  return true;
}

/**
 * Issue and email an email-verification OTP.
 */
async function issueEmailVerificationOtp(user, context) {
  const code = await createOtp(user, OTP_TYPES.EMAIL_VERIFICATION, context);
  await mailService.sendVerificationOtp({ to: user.email, name: user.name, code });
}

module.exports = {
  generateCode,
  createOtp,
  verifyOtp,
  issueEmailVerificationOtp,
};
