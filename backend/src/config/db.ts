import mongoose from 'mongoose';
import dotenv from 'dotenv';
import type { FastifyInstance } from 'fastify';

dotenv.config({ path: './.env' });

const databaseConnector = async (server: FastifyInstance): Promise<void> => {
  const MONGODB_URI = process.env.DEV_MONGODB_URI;

  if (!MONGODB_URI) {
    server.log.error('FATAL: MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    server.log.info('MongoDB successfully connected!');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    server.log.error(`MongoDB connection error: ${message}`);
    process.exit(1);
  }
};

export default databaseConnector;
