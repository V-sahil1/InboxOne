'use strict';

/**
 * User model — authentication-capable, following the project conventions:
 *   - `paranoid: true` for soft deletes (deleted_at)
 *   - `underscored: true` for snake_case columns
 *   - `defaultScope` to never leak the password hash by default
 *   - a VIRTUAL `password` field + hooks that hash it into `passwordHash`
 *   - `validatePassword()` instance method for login checks
 *
 * Password hashing lives in the model (not the service) so it can never be
 * bypassed: any code path that sets `user.password` and saves gets a hash.
 * Read the hash back with the `withSecret` scope (login only).
 */

const bcrypt = require('bcrypt');

const env = require('../config/env');

async function hashPasswordHook(user, options) {
  // Only (re)hash when the virtual `password` was actually set.
  if (!user.changed('password')) return;
  const plain = user.get('password');
  if (!plain) return;
  user.passwordHash = await bcrypt.hash(plain, env.security.bcryptSaltRounds);
  // On UPDATE, Sequelize snapshots the fields-to-persist from changed()
  // BEFORE hooks run — and only the virtual `password` was changed. Add
  // `passwordHash` explicitly so the new hash is actually written.
  if (options && Array.isArray(options.fields) && !options.fields.includes('passwordHash')) {
    options.fields.push('passwordHash');
  }
}

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(160),
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
        set(value) {
          // Normalize e-mails so uniqueness is case-insensitive.
          this.setDataValue('email', String(value).trim().toLowerCase());
        },
      },
      passwordHash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // Transient, never persisted. Assigning it triggers the hashing hooks.
      password: {
        type: DataTypes.VIRTUAL,
        validate: {
          len: {
            args: [8, 128],
            msg: 'Password must be between 8 and 128 characters',
          },
        },
      },
      role: {
        type: DataTypes.ENUM('admin', 'agent'),
        allowNull: false,
        defaultValue: 'agent',
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      // Null until the user verifies their email via OTP.
      emailVerifiedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      // Convenience boolean derived from emailVerifiedAt (not persisted).
      isEmailVerified: {
        type: DataTypes.VIRTUAL,
        get() {
          return Boolean(this.getDataValue('emailVerifiedAt'));
        },
      },
      lastLoginAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'users',
      paranoid: true, // enables deleted_at soft deletes
      defaultScope: {
        attributes: { exclude: ['passwordHash'] },
      },
      scopes: {
        withSecret: { attributes: { include: ['passwordHash'] } },
      },
      hooks: {
        // Hash in beforeValidate (not beforeCreate/Update) so `passwordHash`
        // is populated before the `allowNull: false` validation runs.
        beforeValidate: hashPasswordHook,
      },
    },
  );

  /**
   * Compare a plaintext password against the stored hash.
   * Requires the instance to have been loaded with the `withSecret` scope.
   * @param {string} plain
   * @returns {Promise<boolean>}
   */
  User.prototype.validatePassword = function validatePassword(plain) {
    if (!this.passwordHash) return Promise.resolve(false);
    return bcrypt.compare(plain, this.passwordHash);
  };

  User.associate = (models) => {
    User.hasMany(models.RefreshToken, {
      foreignKey: 'userId',
      as: 'refreshTokens',
      onDelete: 'CASCADE',
    });
    User.hasMany(models.Otp, {
      foreignKey: 'userId',
      as: 'otps',
      onDelete: 'CASCADE',
    });
  };

  return User;
};
