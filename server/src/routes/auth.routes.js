'use strict';

/**
 * Auth routes — mounted at `${API_PREFIX}/auth`.
 *
 *   POST /register         create account + email OTP           (public, throttled)
 *   POST /verify-email     confirm OTP → verify + issue tokens  (public, throttled)
 *   POST /resend-otp       re-send verification OTP             (public, throttled)
 *   POST /login            email + password → tokens            (public, throttled)
 *   POST /refresh          rotate refresh token → new tokens    (public, throttled)
 *   POST /logout           revoke the current refresh token     (public)
 *   POST /logout-all       revoke all refresh tokens            (auth)
 *   GET  /me               current user                         (auth)
 *   POST /change-password  change password + revoke sessions    (auth)
 */

const express = require('express');

const authController = require('../controllers/auth.controller');
const { authenticate, authLimiter, validate } = require('../middlewares');
const authValidation = require('../validations/auth.validation');

const router = express.Router();

router.post('/register', authLimiter, validate(authValidation.register), authController.register);
router.post(
  '/verify-email',
  authLimiter,
  validate(authValidation.verifyEmail),
  authController.verifyEmail,
);
router.post(
  '/resend-otp',
  authLimiter,
  validate(authValidation.resendOtp),
  authController.resendOtp,
);
router.post('/login', authLimiter, validate(authValidation.login), authController.login);
router.post('/refresh', authLimiter, validate(authValidation.refresh), authController.refresh);
router.post('/logout', validate(authValidation.logout), authController.logout);

router.post('/logout-all', authenticate, authController.logoutAll);
router.get('/me', authenticate, authController.me);
router.post(
  '/change-password',
  authenticate,
  validate(authValidation.changePassword),
  authController.changePassword,
);

module.exports = router;
