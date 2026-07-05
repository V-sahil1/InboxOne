'use strict';

/**
 * BullMQ worker process (run separately from the API: `npm run worker`).
 *
 * Spins up one Worker per queue, wires lifecycle logging, connects to the
 * database (processors will need it), and shuts down gracefully.
 */

const { Worker, QueueEvents } = require('bullmq');

const { connectDatabase, disconnectDatabase } = require('../config/database');
const env = require('../config/env');
const logger = require('../config/logger');
const { bullConnection, disconnectRedis } = require('../config/redis');

const processors = require('./processors');
const QUEUE_NAMES = require('./queueNames');

const workers = [];
const queueEvents = [];

async function start() {
  await connectDatabase();

  for (const name of Object.values(QUEUE_NAMES)) {
    const worker = new Worker(name, processors[name], {
      connection: bullConnection,
      prefix: env.queue.prefix,
      concurrency: env.queue.concurrency,
    });

    worker.on('completed', (job) => logger.debug(`✔ ${name}:${job.id} completed`));
    worker.on('failed', (job, err) =>
      logger.error(`✖ ${name}:${job?.id} failed: ${err.message}`, { stack: err.stack }),
    );
    worker.on('error', (err) => logger.error(`Worker error (${name}): ${err.message}`));

    const events = new QueueEvents(name, { connection: bullConnection, prefix: env.queue.prefix });
    events.on('stalled', ({ jobId }) => logger.warn(`Job stalled ${name}:${jobId}`));

    workers.push(worker);
    queueEvents.push(events);
    logger.info(`Worker started for queue: ${name} (concurrency ${env.queue.concurrency})`);
  }

  logger.info('✔ BullMQ workers running');
}

async function shutdown(signal) {
  logger.info(`${signal} received — shutting down workers…`);
  try {
    await Promise.all(workers.map((w) => w.close()));
    await Promise.all(queueEvents.map((e) => e.close()));
    await disconnectDatabase();
    await disconnectRedis();
    process.exit(0);
  } catch (err) {
    logger.error(`Error during worker shutdown: ${err.message}`);
    process.exit(1);
  }
}

['SIGINT', 'SIGTERM'].forEach((sig) => process.on(sig, () => shutdown(sig)));
process.on('unhandledRejection', (reason) =>
  logger.error(`Unhandled rejection in worker: ${reason}`),
);

start().catch((err) => {
  logger.error(`Failed to start workers: ${err.message}`, { stack: err.stack });
  process.exit(1);
});
