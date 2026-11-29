import mongoose from 'mongoose';

const positiveInteger = (value, fallback, name) => {
  const parsed = Number(value ?? fallback);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw new Error(name + ' must be a positive integer.');
  return parsed;
};

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error('MONGODB_URI is required. Configure it in the backend environment before starting AHub.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: positiveInteger(process.env.MONGO_SELECTION_TIMEOUT_MS, 8000, 'MONGO_SELECTION_TIMEOUT_MS'),
    connectTimeoutMS: positiveInteger(process.env.MONGO_CONNECT_TIMEOUT_MS, 8000, 'MONGO_CONNECT_TIMEOUT_MS'),
    maxPoolSize: positiveInteger(process.env.MONGO_MAX_POOL_SIZE, 20, 'MONGO_MAX_POOL_SIZE'),
  });
  console.log('MongoDB connected: ' + mongoose.connection.host + '/' + mongoose.connection.name);
};
