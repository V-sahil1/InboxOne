'use strict';

/**
 * Single source of truth for queue names. Import these constants everywhere
 * instead of hard-coding strings, so producers and workers can never drift.
 */
module.exports = Object.freeze({
  MESSAGES: 'messages', // outbound WhatsApp message delivery
  WEBHOOKS: 'webhooks', // inbound webhook processing
  CAMPAIGNS: 'campaigns', // bulk/scheduled campaign sends
  NOTIFICATIONS: 'notifications', // internal notifications / emails
});
