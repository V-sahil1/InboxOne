'use strict';

/**
 * API v1 router. Feature routers get mounted here as they are built, e.g.:
 *   router.use('/auth', require('./auth.routes'));
 *   router.use('/contacts', require('./contact.routes'));
 *   router.use('/conversations', require('./conversation.routes'));
 *
 * Note: health routes are mounted at the app root (not under the API prefix)
 * so orchestrators can probe them without version coupling — see app.js.
 */

const express = require('express');

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'WhatsApp CRM API',
    version: 'v1',
  });
});

// ── Feature routes (added incrementally) ────────────────────────────────
router.use('/auth', require('./auth.routes'));
// router.use('/contacts', require('./contact.routes'));
// router.use('/conversations', require('./conversation.routes'));
// router.use('/messages', require('./message.routes'));

module.exports = router;
