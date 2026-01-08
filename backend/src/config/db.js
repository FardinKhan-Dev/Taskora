import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });


const databaseConnector = async (server) => {
    const MONGODB_URI = process.env.MONGODB_URI;

    if (!MONGODB_URI) {
        server.log.error('FATAL: MONGODB_URI is not defined in environment variables.');
        process.exit(1);
    }

    try {
        await mongoose.connect(MONGODB_URI, {
            serverSelectionTimeoutMS: 10000,
        });
        server.log.info('MongoDB successfully connected!');
    } catch (error) {
        server.log.error(`MongoDB connection error: ${error.message}`);
        process.exit(1);
    }
};

export default databaseConnector;