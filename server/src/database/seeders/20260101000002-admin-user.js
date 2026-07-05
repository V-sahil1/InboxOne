'use strict';

/**
 * Seeds an initial admin user so a fresh install has someone who can log in.
 *
 * Credentials come from ADMIN_EMAIL / ADMIN_PASSWORD (falling back to dev
 * defaults). CHANGE THE PASSWORD IMMEDIATELY in any non-dev environment.
 * Idempotent: re-running is a no-op thanks to ON CONFLICT DO NOTHING.
 */

const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@example.com')
  .trim()
  .toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;

module.exports = {
  async up(queryInterface) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);
    const now = new Date();

    await queryInterface.bulkInsert(
      'users',
      [
        {
          id: uuidv4(),
          name: 'Administrator',
          email: ADMIN_EMAIL,
          password_hash: passwordHash,
          role: 'admin',
          is_active: true,
          email_verified_at: now, // seeded admin is pre-verified
          created_at: now,
          updated_at: now,
        },
      ],
      { ignoreDuplicates: true },
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { email: ADMIN_EMAIL });
  },
};
