import { createWriteStream, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

// Determine log directory and ensure it exists
const LOG_DIR = join(process.cwd(), 'logs');
if (!existsSync(LOG_DIR)) {
  mkdirSync(LOG_DIR);
}

// Define log levels and their numeric severity
const LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

// Determine current log level (default to 'info' in production, 'debug' otherwise)
const CURRENT_LEVEL = process.env.NODE_ENV === 'production' ? 'info' : 'debug';
const CURRENT_SEVERITY = LEVELS[CURRENT_LEVEL];

// Create write streams for each level
const streams = {
  error: createWriteStream(join(LOG_DIR, 'error.log'), { flags: 'a' }),
  warn: createWriteStream(join(LOG_DIR, 'warn.log'), { flags: 'a' }),
  info: createWriteStream(join(LOG_DIR, 'info.log'), { flags: 'a' }),
  debug: createWriteStream(join(LOG_DIR, 'debug.log'), { flags: 'a' }),
};

function formatMessage (level, message) {
  return `${new Date().toISOString()} [${level.toUpperCase()}] ${message}\n`;
}

function log (level, message) {
  if (LEVELS[level] <= CURRENT_SEVERITY) {
    const formatted = formatMessage(level, typeof message === 'object' ? JSON.stringify(message) : message);
    // Console output based on level
    if (level === 'error') console.error(formatted.trim());
    else if (level === 'warn') console.warn(formatted.trim());
    else if (level === 'info') console.info(formatted.trim());
    else console.debug(formatted.trim());
    // Persist to file
    const stream = streams[level];
    if (stream && !stream.destroyed) {
      stream.write(formatted);
    }
  }
}

const logger = {
  setLevel (newLevel) {
    if (LEVELS[newLevel] !== undefined) {
      // Update runtime severity
      CURRENT_SEVERITY = LEVELS[newLevel];
    }
  },
  error (msg) { log('error', msg); },
  warn (msg) { log('warn', msg); },
  info (msg) { log('info', msg); },
  debug (msg) { log('debug', msg); },
};

export default logger;
