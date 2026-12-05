import mongoose from 'mongoose'

/**
 * Guards database-backed routes when MongoDB is not connected.
 * Responds with 503 Service Unavailable and a plain message.
 */
export function requireDb(_req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'The database is temporarily unavailable. Please try again in a moment.',
    })
  }
  return next()
}
