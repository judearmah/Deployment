import { sanitizeText, sanitizeUrl } from '../utils/sanitizeLog.js'

/**
 * Central error-handling middleware that formats all JSON error responses in one place.
 * Returns a plain sentence for 500s in production and never leaks secrets or stack traces to clients.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request body.' })
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path || 'id'}.` })
  }

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors ?? {})
      .map((item) => item.message)
      .join(' ')
    return res.status(400).json({ error: message || 'Validation failed.' })
  }

  if (err.code === 11000) {
    const duplicateField = err.keyValue ? Object.keys(err.keyValue)[0] : null
    const message = duplicateField
      ? `A record with this ${duplicateField} already exists.`
      : 'A record with this value already exists.'
    return res.status(409).json({ error: message })
  }

  const status = err.status || err.statusCode || 500
  if (status >= 500) {
    const safeUrl = sanitizeUrl(req?.originalUrl)
    const safeMessage = sanitizeText(err?.message || 'Unknown error')
    console.error(`[${new Date().toISOString()}] ERROR ${req?.method ?? ''} ${safeUrl} -> ${status}: ${safeMessage}`)

    if (process.env.NODE_ENV !== 'production' && err?.stack) {
      console.error(sanitizeText(err.stack))
    }

    return res.status(500).json({
      error:
        process.env.NODE_ENV === 'production'
          ? 'Something went wrong on our end. Please try again in a moment.'
          : safeMessage || 'Something went wrong on our end. Please try again in a moment.',
    })
  }

  return res.status(status).json({ error: err.message })
}
