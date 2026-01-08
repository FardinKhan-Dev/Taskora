import { Redis } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config({ path: "./.env" });

const redisConnector = async (server) => {

    let client, subscriberClient;

    // Support both URL-based (Upstash) and host/port configuration
    if (process.env.REDIS_URL) {
        // Use Upstash or other cloud Redis URL
        const redisOptions = {
            maxRetriesPerRequest: null,
            enableReadyCheck: false,
        };

        client = new Redis(process.env.REDIS_URL, redisOptions);
        subscriberClient = new Redis(process.env.REDIS_URL, redisOptions);
    } else {
        // Fallback to local Redis (Docker or localhost)
        const redisConfig = {
            host: process.env.REDIS_HOST || '127.0.0.1',
            port: process.env.REDIS_PORT || 6379,
            maxRetriesPerRequest: null,
        };

        client = new Redis(redisConfig);
        subscriberClient = new Redis(redisConfig);
    }

    client.on('connect', () => {
        server.log.info('Redis successfully connected (Main)!');
    });


    subscriberClient.on('connect', () => {
        server.log.info('Redis successfully connected (Subscriber)!');
    });

    client.on('error', (error) => {
        server.log.error(`Redis connection error (Main): ${error.message}`);
    });

    try {
        await client.ping();
        await subscriberClient.ping();
    } catch (error) {
        server.log.error(`Redis ping failed: ${error.message}`);
        process.exit(1);
    }

    server.decorate('redisSubscriber', subscriberClient);

    return client;
};

export { redisConnector };