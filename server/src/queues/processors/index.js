'use strict';

/**
 * Maps each queue name to its processor function `(job) => Promise<any>`.
 *
 * Processors contain NO business logic yet — they log and resolve. Fill these
 * in as features land (send message via provider, persist webhook, etc.).
 */

const logger = require('../../config/logger');
const QUEUE_NAMES = require('../queueNames');

const noop = (label) => async (job) => {
  logger.info(`[${label}] processing job ${job.name} (${job.id})`, { data: job.data });
  // TODO: implement handler
  return { ok: true };
};

module.exports = {
  [QUEUE_NAMES.MESSAGES]: noop('messages'),
  [QUEUE_NAMES.WEBHOOKS]: noop('webhooks'),
  [QUEUE_NAMES.CAMPAIGNS]: noop('campaigns'),
  [QUEUE_NAMES.NOTIFICATIONS]: noop('notifications'),
};
