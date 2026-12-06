import mongoose from 'mongoose';
import dotenv from 'dotenv';
import pino from 'pino';

dotenv.config({ path: './.env' });

const workerDbLogger = pino({ name: 'mongodb-worker', level: 'info' });

export const connectWorkerDB = async (): Promise<void> => {
  const MONGODB_URI = process.env.DEV_MONGODB_URI;

  if (!MONGODB_URI) {
    workerDbLogger.fatal('FATAL: MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    workerDbLogger.info('Worker successfully connected to MongoDB.');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    workerDbLogger.error(`MongoDB connection error: ${message}`);
    process.exit(1);
  }
};
