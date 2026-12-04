import mongoose from 'mongoose';

let mongoConnected = false;

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase(): Promise<boolean> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.log('[DB] MONGODB_URI not set. Using local persistent JSON store (.data/store.json) until MongoDB Atlas URI is configured.');
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 6000,
    });
    mongoConnected = true;
    console.log('[DB] Connected to MongoDB Atlas');
    return true;
  } catch (err) {
    console.error('[DB] Failed to connect to MongoDB Atlas, falling back to local persistent JSON store:', (err as Error).message);
    mongoConnected = false;
    return false;
  }
}
