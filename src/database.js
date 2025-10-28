import mongoose from 'mongoose';
import { config } from 'dotenv';
import logger from './utils/logger.js';

config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/octodock';

const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    logger.info('MongoDB connected');
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

export default connectDB;
