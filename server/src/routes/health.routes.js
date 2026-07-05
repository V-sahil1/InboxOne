'use strict';

const express = require('express');

const { sequelize } = require('../config/database');
const { redis } = require('../config/redis');
const asyncHandler = require('../utils/asyncHandler');

const router = express.Router();

/**
 * Liveness probe — is the process up?
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json({ success: true, status: 'ok', uptime: process.uptime() });
  }),
);

/**
 * Readiness probe — can we reach our dependencies (Postgres + Redis)?
 */
router.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    const checks = { database: 'down', redis: 'down' };

    try {
      await sequelize.authenticate();
      checks.database = 'up';
    } catch {
      /* leave as down */
    }

    try {
      const pong = await redis.ping();
      checks.redis = pong === 'PONG' ? 'up' : 'down';
    } catch {
      /* leave as down */
    }

    const healthy = Object.values(checks).every((v) => v === 'up');
    res.status(healthy ? 200 : 503).json({ success: healthy, checks });
  }),
);

module.exports = router;
