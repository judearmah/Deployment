import mongoose from 'mongoose'

/**
 * Connects to MongoDB using MONGO_URI from the environment.
 * Exits the process if the URI is missing or the connection fails.
 */
export async function connectDB() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not set.')
  }

  const conn = await mongoose.connect(uri)
  console.log(`MongoDB connected: ${conn.connection.host}`)
  return conn
}
