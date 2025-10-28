import express from 'express';
import { registerUser, loginUser, getProfile, logoutUser } from '../controllers/auth.js';
import rateLimit from '../middleware/rateLimit.js';
import authMiddleware from '../middleware/auth.js';
import logger from '../utils/logger.js';

const router = express.Router();

router.post('/register', rateLimit, async (req, res) => {
  try {
    const result = await registerUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    logger.error('Register error:', err);
    res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
  }
});

router.post('/login', rateLimit, async (req, res) => {
  try {
    const result = await loginUser(req.body);
    res.json(result);
  } catch (err) {
    logger.error('Login error:', err);
    res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
  }
});

router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await getProfile(req.user);
    res.json(result);
  } catch (err) {
    logger.error('Profile error:', err);
    res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
  }
});

router.post('/logout', authMiddleware, async (req, res) => {
  try {
    await logoutUser(req.user);
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    logger.error('Logout error:', err);
    res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
  }
});

export default router;
