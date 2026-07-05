'use strict';

/**
 * BullMQ producer side.
 *
 * Instantiates a `Queue` per queue name and exposes helpers to enqueue jobs.
 * Workers live separately in `worker.js` (run as their own process so job
 * processing scales independently of the API).
 */

const { Queue } = require('bullmq');

const env = require('../config/env');
const logger = require('../config/logger');
const { bullConnection } = require('../config/redis');

const QUEUE_NAMES = require('./queueNames');

const defaultJobOptions = {
  attempts: 3,
  backoff: { type: 'exponential', delay: 2000 },
  removeOnComplete: { age: 24 * 3600, count: 1000 },
  removeOnFail: { age: 7 * 24 * 3600 },
};

/** @type {Record<string, import('bullmq').Queue>} */
const queues = {};

for (const name of Object.values(QUEUE_NAMES)) {
  queues[name] = new Queue(name, {
    connection: bullConnection,
    prefix: env.queue.prefix,
    defaultJobOptions,
  });
}

/**
 * Enqueue a job on a named queue.
 * @param {string} queueName - one of QUEUE_NAMES
 * @param {string} jobName
 * @param {object} data
 * @param {import('bullmq').JobsOptions} [opts]
 */
async function addJob(queueName, jobName, data, opts = {}) {
  const queue = queues[queueName];
  if (!queue) throw new Error(`Unknown queue: ${queueName}`);
  const job = await queue.add(jobName, data, opts);
  logger.debug(`Enqueued job ${jobName} (${job.id}) on ${queueName}`);
  return job;
}

async function closeQueues() {
  await Promise.all(Object.values(queues).map((q) => q.close()));
  logger.info('BullMQ queues closed');
}

module.exports = { queues, addJob, closeQueues, QUEUE_NAMES, defaultJobOptions };
