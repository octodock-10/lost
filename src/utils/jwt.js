import jwt from 'jsonwebtoken';

// Load secret and default expiration from environment variables.
// Fallback values are provided for development/testing purposes only.
const JWT_SECRET = process.env.JWT_SECRET || 'development_secret_key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

/**
 * Generates a signed JWT for a given user payload.
 * The payload should contain at least a unique identifier (e.g., id).
 * Additional non‑sensitive fields (like email) can be included.
 *
 * @param {Object} payload - The data to embed in the token.
 * @param {Object} [options] - Optional jwt.sign options (e.g., custom expiresIn).
 * @returns {string} Signed JWT.
 */
export function generateToken(payload, options = {}) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid payload supplied for token generation');
  }

  const signOptions = {
    expiresIn: options.expiresIn || JWT_EXPIRES_IN,
    ...options,
  };

  return jwt.sign(payload, JWT_SECRET, signOptions);
}

/**
 * Verifies a JWT and returns the decoded payload.
 * Throws an error if verification fails.
 *
 * @param {string} token - JWT string to verify.
 * @returns {Object} Decoded token payload.
 */
export function verifyToken(token) {
  if (!token || typeof token !== 'string') {
    throw new Error('Token must be a non‑empty string');
  }

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    // Re‑throw with a generic message to avoid leaking internal details.
    throw new Error('Invalid or expired token');
  }
}

/**
 * Extracts the JWT from an Authorization header value.
 * Supports the "Bearer <token>" scheme.
 *
 * @param {string} authHeader - The raw Authorization header.
 * @returns {string|null} The extracted token or null if not present.
 */
export function extractTokenFromHeader(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
    return parts[1];
  }

  return null;
}
