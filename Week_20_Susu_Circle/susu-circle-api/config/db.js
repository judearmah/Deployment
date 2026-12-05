import mongoose from 'mongoose'
import { sanitizeText } from '../utils/sanitizeLog.js'

let listenersAttached = false

/**
 * Connects to MongoDB using MONGO_URI from the environment.
 * Exits the process with a clear, secret-free message if the URI is missing or connection fails.
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.error('Startup failed: MONGO_URI environment variable is not set.')
    process.exit(1)
  }

  if (!listenersAttached) {
    listenersAttached = true
    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB connection error: ${sanitizeText(err.message)}`)
    })
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected. Database routes will return 503 until reconnected.')
    })
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    })
    console.log(`MongoDB connected: ${conn.connection.host}`)
    return conn
  } catch (err) {
    console.error(
      `Failed to connect to MongoDB: ${sanitizeText(err.message)}. Check MONGO_URI and MongoDB Atlas network access.`,
    )
    process.exit(1)
  }
}
