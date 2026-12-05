/**
 * Logs each HTTP request with method, path, response status, and duration.
 */
export function logger(req, res, next) {
  const startedAt = Date.now()

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} (${durationMs}ms)`,
    )
  })

  next()
}
