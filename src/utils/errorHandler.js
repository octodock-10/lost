import logger from './logger.js';

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Helper to create an ApiError.
 * @param {number} status HTTP status code
 * @param {string} message Error message
 * @returns {ApiError}
 */
export const createError = (status, message) => new ApiError(status, message);

/**
 * Express error handling middleware.
 * Logs the error and sends a JSON response with appropriate status code.
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const errorHandler = (err, req, res, next) => {
  // If response is already sent, delegate to default Express handler
  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';

  // Log the error details
  logger.error({
    message: err.message,
    stack: err.stack,
    method: req.method,
    url: req.originalUrl,
    status,
    ip: req.ip,
  });

  const response = {
    error: {
      message,
    },
  };

  // Expose stack trace only in non‑production environments
  if (process.env.NODE_ENV !== 'production') {
    response.error.stack = err.stack;
  }

  res.status(status).json(response);
};

export default errorHandler;
