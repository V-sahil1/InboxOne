'use strict';

/**
 * Nodemailer transport.
 *
 * If MAIL_HOST is configured we build a real SMTP transport. Otherwise we fall
 * back to a `jsonTransport` that doesn't send anything — it serializes the
 * message so it can be logged. This lets the auth/OTP flow work end-to-end in
 * development without SMTP credentials (the OTP shows up in the server logs).
 */

const nodemailer = require('nodemailer');

const env = require('./env');
const logger = require('./logger');

const isLiveTransport = Boolean(env.mail.host);

const transporter = isLiveTransport
  ? nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.secure,
      auth: env.mail.user ? { user: env.mail.user, pass: env.mail.password } : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true });

if (!isLiveTransport) {
  logger.warn(
    'MAIL_HOST not set — using a dev mail transport. Emails are logged, not sent.',
  );
}

/**
 * Send an email. Returns the nodemailer info object.
 * @param {{ to: string, subject: string, text?: string, html?: string }} message
 */
async function sendMail(message) {
  const info = await transporter.sendMail({ from: env.mail.from, ...message });

  if (!isLiveTransport) {
    // In dev, surface the full serialized message (incl. OTP) so it's usable.
    logger.info(`✉  Dev email to ${message.to}: ${info.message}`);
  }
  return info;
}

/**
 * Optional startup connectivity check for live transports. Never throws —
 * a misconfigured mailer should not crash the API.
 */
async function verifyMailer() {
  if (!isLiveTransport) return;
  try {
    await transporter.verify();
    logger.info('✔ SMTP transport ready');
  } catch (err) {
    logger.error(`SMTP transport verification failed: ${err.message}`);
  }
}

module.exports = { transporter, sendMail, verifyMailer, isLiveTransport };
