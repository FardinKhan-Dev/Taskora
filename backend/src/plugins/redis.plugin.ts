import { Redis } from 'ioredis';
import dotenv from 'dotenv';
import type { FastifyInstance } from 'fastify';

dotenv.config({ path: './.env' });

const redisConnector = async (server: FastifyInstance): Promise<Redis> => {
  let client: Redis;
  let subscriberClient: Redis;

  if (process.env.DEV_REDIS_URL) {
    const redisOptions = {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    };

    client = new Redis(process.env.DEV_REDIS_URL, redisOptions);
    subscriberClient = new Redis(process.env.DEV_REDIS_URL, redisOptions);
  } else {
    const redisConfig = {
      host: process.env.REDIS_HOST || '127.0.0.1',
      port: Number(process.env.REDIS_PORT) || 6379,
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

  client.on('error', (error: Error) => {
    server.log.error(`Redis connection error (Main): ${error.message}`);
  });

  try {
    await client.ping();
    await subscriberClient.ping();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    server.log.error(`Redis ping failed: ${message}`);
    process.exit(1);
  }

  server.decorate('redisSubscriber', subscriberClient);

  return client;
};

export { redisConnector };
