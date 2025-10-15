import { Redis } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config({path: "./.env"});


let connection = null;

const redisConnector = async (server) => {
    
    const client = new Redis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: process.env.REDIS_PORT || 6379,
    maxRetriesPerRequest: null,
});
    
    client.on('connect', () => {
        server.log.info('Redis successfully connected!');
    });

    client.on('error', (error) => {
        server.log.error(`Redis connection error: ${error.message}`);
    });
    
    connection = client;

    try {
        await client.ping();
    } catch (error) {
        server.log.error(`Redis ping failed: ${error.message}`);
        process.exit(1);
    }

    return client;
};

export { connection, redisConnector };