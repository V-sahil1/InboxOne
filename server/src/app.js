'use strict';

/**
 * Express application factory.
 *
 * Kept free of any listen()/process concerns so it can be imported by tests
 * and by the HTTP/Socket.IO bootstrap in server.js.
 */

const compression = require('compression');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const express = require('express');
const helmet = require('helmet');

const env = require('./config/env');
const { errorHandler, notFound, apiLimiter, requestLogger } = require('./middlewares');
const apiRouter = require('./routes');
const healthRouter = require('./routes/health.routes');

function createApp() {
  const app = express();

  // Trust the first proxy (needed for correct IPs behind a load balancer).
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // ── Security & parsing ────────────────────────────────────────────────
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(compression());

  // ── Observability ─────────────────────────────────────────────────────
  app.use(requestLogger);

  // ── Health probes (unversioned, unthrottled) ──────────────────────────
  app.use('/health', healthRouter);

  // ── API ───────────────────────────────────────────────────────────────
  app.use(env.apiPrefix, apiLimiter, apiRouter);

  // ── 404 + error handling (must be last) ───────────────────────────────
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
