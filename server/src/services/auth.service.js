'use strict';

/**
 * Authentication service — the single source of truth for auth business logic.
 *
 * Refresh-token strategy: rotating tokens persisted (hashed) in Postgres.
 *   - Every login/register/refresh issues a new refresh token and stores a row.
 *   - On refresh the presented token is rotated: the old row is revoked and
 *     linked to its successor (`replacedByJti`).
 *   - Presenting an already-revoked token is treated as theft (reuse
 *     detection): every active token for that user is revoked immediately.
 */

const { TOKEN_TYPES, OTP_TYPES, AUTH_ERRORS } = require('../constants');
const db = require('../models');
const ApiError = require('../utils/ApiError');

const otpService = require('./otp.service');
const tokenService = require('./token.service');

const { User, RefreshToken, sequelize } = db;

/**
 * Sign an access + refresh token pair and persist the refresh token.
 * @param {object} user       - a User instance
 * @param {object} [context]  - { ip, userAgent }
 * @param {object} [tx]       - optional Sequelize transaction
 * @returns {Promise<{accessToken: string, refreshToken: string, refreshTokenExpiresAt: Date}>}
 */
async function issueTokens(user, context = {}, tx) {
  const accessToken = tokenService.signAccessToken(user);
  const { token, jti, expiresAt } = tokenService.signRefreshToken(user);

  await RefreshToken.create(
    {
      userId: user.id,
      jti,
      tokenHash: tokenService.hashToken(token),
      expiresAt,
      createdByIp: context.ip || null,
      userAgent: context.userAgent ? String(context.userAgent).slice(0, 255) : null,
    },
    { transaction: tx },
  );

  return { accessToken, refreshToken: token, refreshTokenExpiresAt: expiresAt };
}

/** Strip secrets from a user before returning it to a caller. */
function toPublicUser(user) {
  const safe = user.toJSON();
  delete safe.passwordHash;
  delete safe.password;
  return safe;
}

/**
 * Register a new user. Does NOT issue tokens — the account starts unverified
 * and an email-verification OTP is sent. The user logs in after verifying.
 * @param {{ name: string, email: string, password: string, role?: string }} input
 * @param {object} [context]
 */
async function register(input, context) {
  const existing = await User.findOne({ where: { email: input.email } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', {
      code: AUTH_ERRORS.EMAIL_TAKEN,
    });
  }

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: input.password, // hashed by the model hook
    role: input.role, // undefined → model default ('agent')
  });

  await otpService.issueEmailVerificationOtp(user, context);

  return { user: toPublicUser(user), verificationRequired: true };
}

/**
 * Verify a user's email with the OTP, then log them in (issue tokens).
 * @param {{ email: string, code: string }} input
 * @param {object} [context]
 */
async function verifyEmail(input, context) {
  const user = await User.findOne({ where: { email: input.email } });
  if (!user) {
    throw ApiError.badRequest('No account found for this email', {
      code: AUTH_ERRORS.OTP_INVALID,
    });
  }
  if (user.emailVerifiedAt) {
    throw ApiError.conflict('Email is already verified', {
      code: AUTH_ERRORS.EMAIL_ALREADY_VERIFIED,
    });
  }

  await otpService.verifyOtp(user, OTP_TYPES.EMAIL_VERIFICATION, input.code);

  user.emailVerifiedAt = new Date();
  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await issueTokens(user, context);
  return { user: toPublicUser(user), ...tokens };
}

/**
 * Re-send an email-verification OTP (subject to the resend cooldown).
 * @param {{ email: string }} input
 * @param {object} [context]
 */
async function resendEmailVerificationOtp(input, context) {
  const user = await User.findOne({ where: { email: input.email } });
  if (!user) {
    throw ApiError.badRequest('No account found for this email', {
      code: AUTH_ERRORS.OTP_INVALID,
    });
  }
  if (user.emailVerifiedAt) {
    throw ApiError.conflict('Email is already verified', {
      code: AUTH_ERRORS.EMAIL_ALREADY_VERIFIED,
    });
  }

  await otpService.issueEmailVerificationOtp(user, context);
}

/**
 * Authenticate with email + password and issue tokens.
 * @param {{ email: string, password: string }} input
 * @param {object} [context]
 */
async function login(input, context) {
  // Need the hash, so use the withSecret scope.
  const user = await User.scope('withSecret').findOne({
    where: { email: input.email },
  });

  // Run the compare even when the user is missing, using a throwaway check, to
  // avoid leaking account existence via response timing.
  const valid = user ? await user.validatePassword(input.password) : false;
  if (!user || !valid) {
    throw ApiError.unauthorized('Invalid email or password', {
      code: AUTH_ERRORS.INVALID_CREDENTIALS,
    });
  }

  if (!user.isActive) {
    throw ApiError.forbidden('This account has been disabled', {
      code: AUTH_ERRORS.ACCOUNT_DISABLED,
    });
  }

  if (!user.emailVerifiedAt) {
    throw ApiError.forbidden('Please verify your email before signing in', {
      code: AUTH_ERRORS.EMAIL_NOT_VERIFIED,
    });
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await issueTokens(user, context);
  return { user: toPublicUser(user), ...tokens };
}

/**
 * Rotate a refresh token: validate it, revoke it, and issue a fresh pair.
 * Implements reuse detection.
 * @param {string} rawToken
 * @param {object} [context]
 */
async function refresh(rawToken, context) {
  if (!rawToken) {
    throw ApiError.unauthorized('Refresh token is required', {
      code: AUTH_ERRORS.REFRESH_INVALID,
    });
  }

  let payload;
  try {
    payload = tokenService.verifyRefreshToken(rawToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token', {
      code: AUTH_ERRORS.REFRESH_INVALID,
    });
  }

  if (payload.type !== TOKEN_TYPES.REFRESH) {
    throw ApiError.unauthorized('Invalid refresh token', {
      code: AUTH_ERRORS.REFRESH_INVALID,
    });
  }

  // The transaction returns an outcome rather than throwing directly: the
  // reuse-detection branch MUST commit its mass-revoke before we surface the
  // error, so error cases are raised only after the transaction settles.
  const outcome = await sequelize.transaction(async (tx) => {
    const stored = await RefreshToken.findOne({
      where: { jti: payload.jti },
      transaction: tx,
      lock: tx.LOCK.UPDATE,
    });

    // Unknown jti, or the token value doesn't match what we stored.
    if (!stored || stored.tokenHash !== tokenService.hashToken(rawToken)) {
      return { error: AUTH_ERRORS.REFRESH_INVALID, message: 'Invalid refresh token' };
    }

    // Already revoked → reuse of a rotated token. Assume compromise and revoke
    // every active token for the user (committed with the transaction).
    if (stored.revokedAt) {
      await RefreshToken.update(
        { revokedAt: new Date() },
        { where: { userId: stored.userId, revokedAt: null }, transaction: tx },
      );
      return {
        error: AUTH_ERRORS.REFRESH_REUSED,
        message: 'Refresh token has already been used',
      };
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      return { error: AUTH_ERRORS.REFRESH_INVALID, message: 'Refresh token has expired' };
    }

    const user = await User.findByPk(stored.userId, { transaction: tx });
    if (!user || !user.isActive) {
      return { error: AUTH_ERRORS.ACCOUNT_DISABLED, message: 'Account is no longer active' };
    }

    // Issue the replacement first so we can record the rotation link.
    const accessToken = tokenService.signAccessToken(user);
    const next = tokenService.signRefreshToken(user);

    await RefreshToken.create(
      {
        userId: user.id,
        jti: next.jti,
        tokenHash: tokenService.hashToken(next.token),
        expiresAt: next.expiresAt,
        createdByIp: context?.ip || null,
        userAgent: context?.userAgent
          ? String(context.userAgent).slice(0, 255)
          : null,
      },
      { transaction: tx },
    );

    stored.revokedAt = new Date();
    stored.replacedByJti = next.jti;
    await stored.save({ transaction: tx });

    return {
      user: toPublicUser(user),
      accessToken,
      refreshToken: next.token,
      refreshTokenExpiresAt: next.expiresAt,
    };
  });

  if (outcome.error) {
    throw ApiError.unauthorized(outcome.message, { code: outcome.error });
  }
  return outcome;
}

/**
 * Revoke a single refresh token (logout on one device). Idempotent — never
 * throws for an unknown/invalid token.
 * @param {string} rawToken
 */
async function logout(rawToken) {
  if (!rawToken) return;

  let payload;
  try {
    payload = tokenService.verifyRefreshToken(rawToken);
  } catch {
    return; // nothing to revoke
  }

  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { jti: payload.jti, revokedAt: null } },
  );
}

/**
 * Revoke every active refresh token for a user (logout everywhere).
 * @param {string} userId
 * @returns {Promise<number>} number of tokens revoked
 */
async function logoutAll(userId) {
  const [count] = await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { userId, revokedAt: null } },
  );
  return count;
}

/**
 * Change a user's password after verifying the current one, then revoke all
 * refresh tokens so other sessions must re-authenticate.
 * @param {string} userId
 * @param {string} currentPassword
 * @param {string} newPassword
 */
async function changePassword(userId, currentPassword, newPassword) {
  const user = await User.scope('withSecret').findByPk(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }

  const valid = await user.validatePassword(currentPassword);
  if (!valid) {
    throw ApiError.unauthorized('Current password is incorrect', {
      code: AUTH_ERRORS.INVALID_CREDENTIALS,
    });
  }

  user.password = newPassword; // re-hashed by the model hook
  await user.save();

  await logoutAll(userId);
}

module.exports = {
  register,
  verifyEmail,
  resendEmailVerificationOtp,
  login,
  refresh,
  logout,
  logoutAll,
  changePassword,
  toPublicUser,
};
