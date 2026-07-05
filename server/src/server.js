'use strict';

/**
 * Application entry point.
 *
 * Responsibilities:
 *   1. Connect to Postgres and Redis (fail fast if unreachable).
 *   2. Create the Express app and wrap it in an HTTP server.
 *   3. Attach Socket.IO.
 *   4. Start listening.
 *   5. Handle graceful shutdown and last-resort process error handlers.
 *
 * BullMQ *workers* run in a separate process (`npm run worker`); the API only
 * produces jobs.
 */

const http = require('http');

const createApp = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const env = require('./config/env');
const logger = require('./config/logger');
const { connectRedis, disconnectRedis } = require('./config/redis');
const { closeQueues } = require('./queues');
const { initSocket } = require('./sockets');

let server;

async function bootstrap() {
  // 1. Dependencies
  await connectDatabase();
  await connectRedis();

  // 2. HTTP + app
  const app = createApp();
  server = http.createServer(app);

  // 3. Realtime
  initSocket(server);

  // 4. Listen
  server.listen(env.port, () => {
    logger.info(`🚀 API listening on http://localhost:${env.port} [${env.nodeEnv}]`);
    logger.info(`   API base path: ${env.apiPrefix}`);
  });

  server.on('error', (err) => {
    logger.error(`HTTP server error: ${err.message}`);
    process.exit(1);
  });
}

// ── Graceful shutdown ─────────────────────────────────────────────────────
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} received — shutting down gracefully…`);

  const forceExit = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  forceExit.unref();

  try {
    if (server) await new Promise((resolve) => server.close(resolve));
    await closeQueues();
    await disconnectRedis();
    await disconnectDatabase();
    clearTimeout(forceExit);
    logger.info('Shutdown complete');
    process.exit(0);
  } catch (err) {
    logger.error(`Error during shutdown: ${err.message}`);
    process.exit(1);
  }
}

['SIGINT', 'SIGTERM'].forEach((sig) => process.on(sig, () => shutdown(sig)));

// ── Last-resort handlers ───────────────────────────────────────────────────
process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled promise rejection: ${reason}`, {
    reason: reason instanceof Error ? reason.stack : reason,
  });
});

process.on('uncaughtException', (err) => {
  logger.error(`Uncaught exception: ${err.message}`, { stack: err.stack });
  // Uncaught exceptions leave the process in an undefined state — exit.
  shutdown('uncaughtException');
});

bootstrap().catch((err) => {
  logger.error(`Failed to start server: ${err.message}`, { stack: err.stack });
  process.exit(1);
});
