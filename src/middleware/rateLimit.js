import logger from '../utils/logger.js'

const WINDOW_MS = process.env.RATE_LIMIT_WINDOW_MS ? parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) : 60 * 1000 // 1 minute
const MAX_REQUESTS = process.env.RATE_LIMIT_MAX ? parseInt(process.env.RATE_LIMIT_MAX, 10) : 100

// In‑memory store: IP -> { count, startTime }
const ipStore = new Map()

function rateLimit(req, res, next) {
  try {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.connection?.remoteAddress || 'unknown'
    const now = Date.now()

    let record = ipStore.get(ip)
    if (!record) {
      record = { count: 1, startTime: now }
      ipStore.set(ip, record)
    } else {
      // Reset the window if elapsed time exceeds the configured window
      if (now - record.startTime > WINDOW_MS) {
        record.count = 1
        record.startTime = now
      } else {
        record.count += 1
      }
    }

    if (record.count > MAX_REQUESTS) {
      logger.warn(`Rate limit exceeded for IP ${ip}`)
      res.status(429).json({ error: 'Too many requests, please try again later.' })
      return
    }

    next()
  } catch (err) {
    logger.error('Rate limit middleware error', err)
    next(err)
  }
}

export default rateLimit