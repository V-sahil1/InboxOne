'use strict';

/**
 * Application email senders. Keeps message content/templates in one place;
 * transport concerns live in config/mailer.js.
 */

const env = require('../config/env');
const { sendMail } = require('../config/mailer');

const BRAND = 'WhatsApp CRM';

/**
 * Send the email-verification OTP.
 * @param {{ to: string, name?: string, code: string }} params
 */
async function sendVerificationOtp({ to, name, code }) {
  const minutes = env.otp.expiresInMinutes;
  const greeting = name ? `Hi ${name},` : 'Hi,';

  const text = [
    greeting,
    '',
    `Your ${BRAND} verification code is: ${code}`,
    `It expires in ${minutes} minutes.`,
    '',
    "If you didn't create an account, you can ignore this email.",
  ].join('\n');

  const html = `
  <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#111">
    <div style="text-align:center;margin-bottom:16px">
      <div style="display:inline-flex;width:44px;height:44px;border-radius:12px;background:#25D366;color:#fff;align-items:center;justify-content:center;font-size:22px;font-weight:700;line-height:44px">W</div>
    </div>
    <h2 style="text-align:center;color:#075E54;margin:0 0 8px">Verify your email</h2>
    <p style="margin:0 0 16px">${greeting}</p>
    <p style="margin:0 0 16px">Use the code below to verify your ${BRAND} account:</p>
    <div style="text-align:center;margin:24px 0">
      <span style="display:inline-block;font-size:32px;letter-spacing:8px;font-weight:700;color:#075E54;background:#DCF8C6;padding:12px 20px;border-radius:12px">${code}</span>
    </div>
    <p style="margin:0 0 8px;color:#555">This code expires in ${minutes} minutes.</p>
    <p style="margin:16px 0 0;color:#999;font-size:12px">If you didn't create an account, you can safely ignore this email.</p>
  </div>`;

  return sendMail({ to, subject: `Your ${BRAND} verification code`, text, html });
}

module.exports = { sendVerificationOtp };
