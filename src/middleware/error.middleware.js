'use strict';

/**
 * Handles requests to routes that do not exist.
 */
function notFoundHandler(req, res, _next) {
  res.status(404).json({
    ok: false,
    error: 'Route not found',
    method: req.method,
    path: req.originalUrl,
  });
}

/**
 * Central error handler.
 * Avoids exposing stack traces, API keys, or sensitive medical data in responses.
 */
function errorHandler(err, _req, res, _next) {
  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      ok: false,
      error: 'Invalid JSON in request body.',
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      ok: false,
      error: 'Request payload is too large.',
    });
  }

  // Only log minimal non-sensitive metadata on unexpected server errors.
  if (statusCode >= 500) {
    console.error(`[ERROR] status=${statusCode} name=${err.name || 'Error'}`);
  }

  return res.status(statusCode).json({
    ok: false,
    error: statusCode >= 500 ? 'Internal server error.' : err.message || 'Request failed.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
