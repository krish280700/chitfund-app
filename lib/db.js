import mongoose from 'mongoose';
import Setting from './models/Setting';

const MONGODB_URI = process.env.MONGODB_URI;

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const OPTS = {
  bufferCommands: false,       // fail fast instead of queuing when disconnected
  maxPoolSize: 10,
  minPoolSize: 1,
  serverSelectionTimeoutMS: 10000, // 10s to find a server
  socketTimeoutMS: 45000,          // 45s socket idle timeout
  connectTimeoutMS: 10000,         // 10s TCP connect timeout
  heartbeatFrequencyMS: 10000,     // check connection health every 10s
};

export default async function connectDB() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  // Reuse only if the connection is genuinely alive (readyState 1 = connected)
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // If the previous connection is broken, reset so we reconnect cleanly
  if (mongoose.connection.readyState === 0 || mongoose.connection.readyState === 3) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, OPTS)
      .then(async (m) => {
        // Seed default setting once per fresh connection
        await Setting.updateOne(
          { key: 'max_chits_per_member' },
          { $setOnInsert: { key: 'max_chits_per_member', value: 2 } },
          { upsert: true }
        );
        return m;
      })
      .catch((err) => {
        // Clear so the next request retries from scratch
        cached.promise = null;
        cached.conn = null;
        throw err;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    throw err;
  }

  return cached.conn;
}
