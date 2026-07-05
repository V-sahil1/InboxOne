'use strict';

/**
 * RefreshToken model — persisted, rotating, revocable refresh tokens.
 *
 * We never store the raw refresh token. Each row keys off the JWT's unique
 * `jti` claim and stores a SHA-256 hash of the token value (`tokenHash`) so a
 * database leak can't be replayed. Rotation on every refresh + reuse detection
 * (a revoked token being presented again) lets us detect and contain theft.
 */

module.exports = (sequelize, DataTypes) => {
  const RefreshToken = sequelize.define(
    'RefreshToken',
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
      // The JWT ID claim (jti) — how we look a token up on refresh.
      jti: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
      },
      // SHA-256 of the raw token; used to detect tampering / mismatched jti.
      tokenHash: {
        type: DataTypes.STRING(64),
        allowNull: false,
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      // Set when the token is rotated out or explicitly revoked (logout).
      revokedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      // The jti of the token that replaced this one (rotation chain).
      replacedByJti: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      createdByIp: {
        type: DataTypes.STRING(64),
        allowNull: true,
      },
      userAgent: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
    },
    {
      tableName: 'refresh_tokens',
      paranoid: false,
      indexes: [
        { fields: ['user_id'] },
        { unique: true, fields: ['jti'] },
      ],
    },
  );

  /**
   * A token is active only if it has neither been revoked nor expired.
   * @returns {boolean}
   */
  RefreshToken.prototype.isActive = function isActive() {
    return !this.revokedAt && this.expiresAt.getTime() > Date.now();
  };

  RefreshToken.associate = (models) => {
    RefreshToken.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      onDelete: 'CASCADE',
    });
  };

  return RefreshToken;
};
