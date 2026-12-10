import mongoose from 'mongoose';

export function validateProductionMongoUri(uri) {
  if (!uri.startsWith('mongodb://')) throw new Error('Production requires an explicit-host mongodb:// URI; run the Atlas configuration helper.');
  const options = new URLSearchParams(uri.split('?')[1] || '');
  if ([...options.keys()].some(key => key.toLowerCase() === 'timeoutms')) throw new Error('Experimental timeoutMS is not supported.');
  if (options.get('tls') !== 'true' && options.get('ssl') !== 'true') throw new Error('Production MongoDB requires TLS.');
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is required');
  }

  if (process.env.NODE_ENV === 'production') validateProductionMongoUri(uri);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.info('MongoDB connected successfully');
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  console.info('MongoDB disconnected');
}
