'use strict';

/**
 * Socket.IO realtime layer.
 *
 * - Uses the Redis adapter so events broadcast correctly across multiple
 *   server instances (horizontal scaling).
 * - `initSocket(httpServer)` attaches Socket.IO to the shared HTTP server.
 * - `getIO()` returns the singleton for use elsewhere (e.g. emitting from a
 *   BullMQ worker via pub/sub, or from a service).
 *
 * No business events are registered yet — only connection lifecycle logging
 * and an auth-middleware placeholder.
 */

const { createAdapter } = require('@socket.io/redis-adapter');
const { Server } = require('socket.io');

const env = require('../config/env');
const logger = require('../config/logger');
const { createRedisClient } = require('../config/redis');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
    path: '/socket.io',
  });

  // Cross-instance broadcasting via Redis pub/sub.
  const pubClient = createRedisClient();
  const subClient = pubClient.duplicate();
  io.adapter(createAdapter(pubClient, subClient));

  // Authentication placeholder — verify a token from the handshake here later.
  io.use((socket, next) => {
    // const token = socket.handshake.auth?.token;
    // TODO: verify JWT and attach socket.user
    next();
  });

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    socket.on('disconnect', (reason) => {
      logger.debug(`Socket disconnected: ${socket.id} (${reason})`);
    });

    // Feature namespaces / event handlers will be registered here, e.g.:
    // registerConversationHandlers(io, socket);
  });

  logger.info('✔ Socket.IO initialized (Redis adapter)');
  return io;
}

function getIO() {
  if (!io) throw new Error('Socket.IO not initialized — call initSocket() first');
  return io;
}

module.exports = { initSocket, getIO };
