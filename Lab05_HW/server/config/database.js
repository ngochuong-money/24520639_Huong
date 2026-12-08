import mongoose from 'mongoose';

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is required');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.info('MongoDB connected successfully');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  console.info('MongoDB disconnected');
}
