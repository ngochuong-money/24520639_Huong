import mongoose from 'mongoose';

import {
  initializeCollections,
} from '../models/domain.models.js';

export async function connectDatabase(
  uri: string,
): Promise<void> {
  if (!uri.trim()) {
    throw new Error('MONGODB_URI is required');
  }

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
  }

  await initializeCollections();

  console.info('MongoDB connected');
}

export async function disconnectDatabase():
  Promise<void> {
  await mongoose.disconnect();
}
