import mongoose from 'mongoose';
import Setting from './models/Setting';

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export default async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  if (cached.conn) {
    console.log('Using cached connection');
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri).then(async (mongoose) => {
      console.log('MongoDB connected');
      await Setting.updateOne(
        { key: 'max_chits_per_member' },
        { $setOnInsert: { key: 'max_chits_per_member', value: 2 } },
        { upsert: true }
      );
      return mongoose;
    }).catch((err) => {
      cached.promise = null; // clear so next request retries
      throw err;
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
