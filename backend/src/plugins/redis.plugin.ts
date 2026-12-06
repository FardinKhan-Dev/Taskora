import { Redis } from 'ioredis';
import dotenv from 'dotenv';
import type { FastifyInstance } from 'fastify';

dotenv.config({ path: './.env' });

const redisConnector = async (server: FastifyInstance): Promise<Redis> => {
  let client: Redis;
  let subscriberClient: Redis;

  const isProd = process.env.NODE_ENV === 'production';
  const activeRedisUrl = isProd
    ? process.env.REDIS_URL
    : process.env.DEV_REDIS_URL || process.env.REDIS_URL;
  const retryStrategy = (times: number) => (times > 5 ? null : Math.min(times * 200, 2000));

  if (activeRedisUrl) {
    const redisOptions = {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      commandTimeout: 3000,
      retryStrategy,
    };

    client = new Redis(activeRedisUrl, redisOptions);
    subscriberClient = new Redis(activeRedisUrl, redisOptions);
  } else {
    const redisConfig = {
      host: process.env.REDIS_HOST || '127.0.0.1',
      port: Number(process.env.REDIS_PORT) || 6379,
      maxRetriesPerRequest: null,
      commandTimeout: 3000,
      retryStrategy,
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

  client.on('error', (error: Error) => {
    server.log.error(`Redis connection error (Main): ${error.message}`);
  });

  subscriberClient.on('error', (error: Error) => {
    server.log.error(`Redis connection error (Subscriber): ${error.message}`);
  });

  try {
    await client.ping();
    await subscriberClient.ping();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    server.log.warn(`Redis unavailable (${message}). Continuing in MongoDB fallback mode without cache/pubsub.`);
  }

  server.decorate('redisSubscriber', subscriberClient);

  return client;
};

export { redisConnector };
