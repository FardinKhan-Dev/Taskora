import { Redis } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config({ path: "./.env" });

// Support both URL-based (Upstash) and host/port configuration
let redisConfig = {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
};

if (process.env.REDIS_URL) {
    // Manually parse URL to ensure options are clear for BullMQ
    try {
        const parsedUrl = new URL(process.env.REDIS_URL);
        redisConfig.host = parsedUrl.hostname;
        redisConfig.port = Number(parsedUrl.port);
        redisConfig.password = parsedUrl.password;
        redisConfig.username = parsedUrl.username;

        // Handle TLS if protocol is rediss:
        if (parsedUrl.protocol === 'rediss:') {
            redisConfig.tls = {
                rejectUnauthorized: false // Often required for cloud Redis providers
            };
        }

    } catch (err) {
        console.error("Failed to parse REDIS_URL:", err);
        // Fallback to direct usage if parse fails (though unlikely if URL is valid)
        redisConfig = process.env.REDIS_URL;
    }
} else {
    // Fallback to local Redis
    redisConfig.host = process.env.REDIS_HOST || '127.0.0.1';
    redisConfig.port = process.env.REDIS_PORT || 6379;
}

// Create the singleton connection for the App
const connection = process.env.REDIS_URL && typeof redisConfig === 'string'
    ? new Redis(redisConfig, { maxRetriesPerRequest: null, enableReadyCheck: false })
    : new Redis(redisConfig);

connection.on('connect', () => {
    console.log('✅ Redis successfully connected!');
});

connection.on('error', (error) => {
    console.log(`Redis connection error: ${error.message}`);
});

export { connection, redisConfig };