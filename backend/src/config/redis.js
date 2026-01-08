import { Redis } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config({ path: "./.env" });

// Support both URL-based (Upstash) and host/port configuration
let connection;

if (process.env.REDIS_URL) {
    // Use Upstash or other cloud Redis URL
    connection = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
        retryStrategy(times) {
            if (times > 3) {
                console.log('⚠️  Redis connection failed after 3 retries');
                return null;
            }
            const delay = Math.min(times * 50, 2000);
            return delay;
        }
    });
} else {
    // Fallback to local Redis (Docker or localhost)
    connection = new Redis({
        host: process.env.REDIS_HOST || '127.0.0.1',
        port: process.env.REDIS_PORT || 6379,
        maxRetriesPerRequest: null,
    });
}

connection.on('connect', () => {
    console.log('✅ Redis successfully connected!');
});

connection.on('error', (error) => {
    console.log(`Redis connection error: ${error.message}`);
});


export { connection };