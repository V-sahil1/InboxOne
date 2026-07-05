'use strict';

/**
 * One-time password (OTP) codes, e.g. for email verification.
 *
 * The raw code is never stored — only a SHA-256 hash (`codeHash`). Each row
 * tracks its `type`, expiry, consumption, and failed-attempt count so we can
 * enforce max-attempts and resend cooldowns. Generic `type` keeps the table
 * reusable for future flows (password reset, 2FA).
 */

module.exports = (sequelize, DataTypes) => {
  const Otp = sequelize.define(
    'Otp',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(40),
        allowNull: false,
      },
      codeHash: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      consumedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      attempts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      createdByIp: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
    },
    {
      tableName: 'otps',
      paranoid: false,
      indexes: [{ fields: ['user_id', 'type'] }],
    },
  );

  /** True if the code is neither consumed nor expired. */
  Otp.prototype.isActive = function isActive() {
    return !this.consumedAt && this.expiresAt.getTime() > Date.now();
  };

  Otp.associate = (models) => {
    Otp.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      onDelete: 'CASCADE',
    });
  };

  return Otp;
};
