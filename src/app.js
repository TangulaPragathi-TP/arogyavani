'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const env = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const helplinesRoutes = require('./routes/helplines.routes');
const assistantRoutes = require('./routes/assistant.routes');
const reportsRoutes = require('./routes/reports.routes');
const locatorRoutes = require('./routes/locator.routes');
const privacyRoutes = require('./routes/privacy.routes');
const phase2Routes = require('./routes/phase2.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

function createApp() {
  const app = express();

  app.disable('x-powered-by');

  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }

  // Security headers (low overhead; allow OpenStreetMap embed frame only when user requests map view)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'frame-src': ["'self'", 'https://www.openstreetmap.org'],
        },
      },
    })
  );

  // CORS: allow configured origins; in development with no CORS_ORIGIN set, allow same-origin
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOrigins.length === 0) {
          return callback(null, true);
        }
        if (env.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS policy'));
      },
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    })
  );

  // Small JSON body limit by default (file uploads will use dedicated middleware in Stage 6)
  app.use(express.json({ limit: '100kb' }));

  // Basic API rate limiter to protect free-tier quotas and keep server responsive
  const apiLimiter = rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMaxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      ok: false,
      error: 'Too many requests. Please wait a moment and try again.',
    },
  });
  app.use('/api', apiLimiter);

  // Serve lightweight static frontend (HTML, CSS, Vanilla JS)
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir, { extensions: ['html'] }));

  // Core API routes
  app.use('/api/health', healthRoutes);
  app.use('/api/helplines', helplinesRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/locator', locatorRoutes);
  app.use('/api/privacy', privacyRoutes);
  app.use('/api/phase2', phase2Routes);

  // 404 and safe error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
