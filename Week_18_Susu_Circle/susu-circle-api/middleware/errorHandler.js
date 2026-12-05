/**
 * Central error-handling middleware that formats all JSON error responses in one place.
 */
export function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request body.' })
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path || 'id'}.` })
  }

  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((item) => item.message)
      .join(' ')
    return res.status(400).json({ error: message || 'Validation failed.' })
  }

  if (err.code === 11000) {
    return res.status(409).json({ error: 'A record with this value already exists.' })
  }

  const status = err.status || err.statusCode || 500
  if (status >= 500) {
    console.error(err)
    return res.status(500).json({ error: 'Internal server error.' })
  }

  return res.status(status).json({ error: err.message })
}
