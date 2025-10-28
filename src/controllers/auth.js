import User from '../models/User.js';
import bcrypt from 'bcrypt';
import { signToken } from '../utils/jwt.js';
import logger from '../utils/logger.js';
import { HttpError } from '../utils/errorHandler.js';

/**
 * Register a new user.
 * Expected body: { name, email, password }
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      throw new HttpError(400, 'Name, email and password are required');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new HttpError(409, 'User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({ name, email, password: hashedPassword });

    const token = signToken({ id: newUser._id, email: newUser.email });
    res.status(201).json({
      token,
      user: { id: newUser._id, name: newUser.name, email: newUser.email }
    });
  } catch (err) {
    logger.error(err);
    next(err);
  }
};

/**
 * Login an existing user.
 * Expected body: { email, password }
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new HttpError(400, 'Email and password are required');
    }

    const user = await User.findOne({ email });
    if (!user) {
      throw new HttpError(401, 'Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      throw new HttpError(401, 'Invalid credentials');
    }

    const token = signToken({ id: user._id, email: user.email });
    res.status(200).json({
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    logger.error(err);
    next(err);
  }
};

/**
 * Retrieve authenticated user's profile.
 * Requires auth middleware to populate req.user.
 */
export const profile = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      throw new HttpError(401, 'Unauthenticated');
    }
    const user = await User.findById(userId).select('-password');
    if (!user) {
      throw new HttpError(404, 'User not found');
    }
    res.status(200).json({ user });
  } catch (err) {
    logger.error(err);
    next(err);
  }
};

export default {
  register,
  login,
  profile
};