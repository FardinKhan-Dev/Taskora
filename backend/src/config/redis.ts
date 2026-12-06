import { Redis, type RedisOptions } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const redisConfig: RedisOptions = {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  lazyConnect: process.env.NODE_ENV === 'test' || process.env.npm_lifecycle_event === 'test',
};

let redisUrlFallback: string | undefined;

if (process.env.DEV_REDIS_URL) {
  try {
    const parsedUrl = new URL(process.env.DEV_REDIS_URL);
    redisConfig.host = parsedUrl.hostname;
    redisConfig.port = Number(parsedUrl.port);
    redisConfig.password = parsedUrl.password;
    redisConfig.username = parsedUrl.username;

    if (parsedUrl.protocol === 'rediss:') {
      redisConfig.tls = {
        rejectUnauthorized: false,
      };
    }
  } catch (err) {
    console.error('Failed to parse REDIS_URL:', err);
    redisUrlFallback = process.env.REDIS_URL;
  }
} else {
  redisConfig.host = process.env.REDIS_HOST || '127.0.0.1';
  redisConfig.port = Number(process.env.REDIS_PORT) || 6379;
}

const connection = redisUrlFallback
  ? new Redis(redisUrlFallback, { maxRetriesPerRequest: null, enableReadyCheck: false })
  : new Redis(redisConfig);

connection.on('connect', () => {
  console.log('✅ Redis successfully connected!');
});

connection.on('error', (error) => {
  console.log(`Redis connection error: ${error.message}`);
});

export { connection, redisConfig };
