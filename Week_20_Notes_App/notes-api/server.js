import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import { connectDB } from './config/db.js'
import authRouter from './routes/auth.js'
import notesRouter from './routes/notes.js'
import tagsRouter from './routes/tags.js'
import { logger } from './middleware/logger.js'
import { requestCounter, getStats } from './middleware/requestCounter.js'
import { requireDb } from './middleware/requireDb.js'
import { notFound, errorHandler } from './middleware/errorHandlers.js'

if (!process.env.JWT_SECRET) {
  console.error('Startup failed: JWT_SECRET is not set in environment variables. Stopping server.')
  process.exit(1)
}

const app = express()
const PORT = process.env.PORT || 4000

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173'

app.use(cors({ origin: CLIENT_URL }), logger, requestCounter, express.json())

app.get('/health', (_req, res) => {
  const readyState = mongoose.connection.readyState
  const isConnected = readyState === 1
  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'ok' : 'error',
    db: isConnected ? 'connected' : 'disconnected',
    readyState,
  })
})
app.get('/stats', getStats)
app.use(requireDb)
app.use('/auth', authRouter)
app.use('/notes', notesRouter)
app.use('/tags', tagsRouter)

app.use(notFound, errorHandler)

await connectDB()

app.listen(PORT, () => {
  console.log(`notes-api running on http://localhost:${PORT}`)
})
