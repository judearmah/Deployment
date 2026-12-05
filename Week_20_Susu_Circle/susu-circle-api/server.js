import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import { errorHandler } from './middleware/errorHandler.js'
import { logger } from './middleware/logger.js'
import { notFound } from './middleware/notFound.js'
import { requireDb } from './middleware/requireDb.js'
import authRouter from './routes/auth.js'
import contributionsRouter from './routes/contributions.js'
import groupsRouter from './routes/groups.js'
import membersRouter from './routes/members.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '.env') })

const ENDPOINTS = [
  'GET /health',
  'POST /auth/register',
  'POST /auth/login',
  'GET /groups',
  'GET /groups/mine',
  'GET /groups/:id',
  'GET /groups/:id/contributions',
  'POST /groups',
  'PATCH /groups/:id',
  'DELETE /groups/:id',
  'GET /members',
  'GET /members?groupId=<id>',
  'POST /members',
  'PATCH /members/:id',
  'DELETE /members/:id',
  'GET /contributions',
  'GET /contributions?groupId=<id>',
  'POST /contributions',
  'DELETE /contributions/:id',
]

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

/**
 * Parses comma-separated origin URLs from an environment variable and strips trailing slashes.
 */
function parseAllowedOrigins(rawValue) {
  if (!rawValue) return []
  return rawValue
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

/**
 * Builds and configures the Express application with middleware, routers, and error handlers.
 */
export function createApp() {
  const app = express()
  const allowedOrigins = parseAllowedOrigins(process.env.CLIENT_URL)

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.length === 0) {
          return callback(null, true)
        }
        const normalized = origin.replace(/\/+$/, '')
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true)
        }
        const err = new Error(`Origin ${origin} not allowed by CORS`)
        err.status = 403
        return callback(err)
      },
    })
  )
  app.use(express.json())
  app.use(logger)

  app.get('/', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      name: 'susu-circle-api',
      endpoints: ENDPOINTS,
    })
  })

  app.get('/health', (_req, res) => {
    const dbState = DB_STATES[mongoose.connection.readyState] ?? 'unknown'
    const isConnected = mongoose.connection.readyState === 1

    res.status(isConnected ? 200 : 503).json({
      status: isConnected ? 'ok' : 'degraded',
      database: dbState,
      uptime: Math.round(process.uptime()),
    })
  })

  app.use('/auth', requireDb, authRouter)
  app.use('/groups', requireDb, groupsRouter)
  app.use('/members', requireDb, membersRouter)
  app.use('/contributions', requireDb, contributionsRouter)

  app.use(notFound)
  app.use(errorHandler)

  return app
}

const isEntrypoint =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isEntrypoint) {
  const PORT = Number(process.env.PORT) || 4000
  const app = createApp()

  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Susu Circle API listening on http://localhost:${PORT}`)
      })
    })
    .catch((err) => {
      console.error('Failed to connect to MongoDB:', err.message)
      process.exit(1)
    })
}
