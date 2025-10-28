import { verifyToken } from '../utils/jwt.js';
import logger from '../utils/logger.js';

/**
 * Authentication middleware that validates JWT tokens.
 * It expects the token in the `Authorization` header using the Bearer scheme.
 * On successful verification, the decoded payload is attached to `req.user`.
 * If verification fails, a 401 response is sent.
 */
export default async function auth(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      logger.warn('Missing Authorization header');
      return res.status(401).json({ error: 'Authentication token missing' });
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      logger.warn('Malformed Authorization header');
      return res.status(401).json({ error: 'Malformed authentication token' });
    }

    const token = parts[1];
    const decoded = await verifyToken(token);
    // Attach decoded payload (e.g., user id, role) to request object for downstream use
    req.user = decoded;
    return next();
  } catch (err) {
    logger.warn('Authentication failed:', err.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}
