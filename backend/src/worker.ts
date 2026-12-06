import { Worker, type Job } from 'bullmq';
import pino from 'pino';
import dotenv from 'dotenv';
import http from 'http';
import { connectWorkerDB } from './config/db.worker';
import { connection, redisConfig } from './config/redis';
import { QueueNames } from './queues/queue';
import { aiProcessor } from './queues/processors/ai.processor';
import { emailProcessor } from './queues/processors/email.processor';
import { reminderProcessor } from './queues/processors/reminder.processor';
import { notificationProcessor } from './queues/processors/notification.processor';

dotenv.config({ path: './.env' });

const isDev = process.env.NODE_ENV !== 'production';
const workerLogger = pino({
  name: 'bullmq-worker',
  level: 'info',
  transport: isDev
    ? {
        target: 'pino-pretty',
        options: {
          translateTime: 'SYS:HH:MM:ss Z',
          ignore: 'pid,hostname,name',
        },
      }
    : undefined,
});

await connection.ping();

let aiWorker: Worker;
let emailWorker: Worker;
let scheduledWorker: Worker;
let notificationWorker: Worker;

const startWorkers = async () => {
  await connectWorkerDB();

  workerLogger.info('BullMQ Worker starting and connected to Redis.');

  aiWorker = new Worker(QueueNames.AI, aiProcessor, {
    connection: redisConfig,
    concurrency: 2,
  });

  emailWorker = new Worker(QueueNames.EMAIL, emailProcessor, {
    connection: redisConfig,
    concurrency: 5,
  });

  scheduledWorker = new Worker(QueueNames.SCHEDULED, reminderProcessor, {
    connection: redisConfig,
    concurrency: 1,
  });

  notificationWorker = new Worker(QueueNames.NOTIFICATION, notificationProcessor, {
    connection: redisConfig,
    concurrency: 10,
  });

  const handleCompletion = (job: Job) => {
    workerLogger.info(
      { jobId: job.id, jobName: job.name, queue: job.queueName, result: job.returnvalue },
      'Job completed successfully.'
    );
  };

  const handleFailure = (job: Job | undefined, err: Error) => {
    workerLogger.error(
      {
        jobId: job?.id,
        jobName: job?.name,
        queue: job?.queueName,
        error: err.message,
        attemptsMade: job?.attemptsMade,
        stack: err.stack,
      },
      'Job failed after all retries. Requires manual inspection.'
    );
  };

  aiWorker.on('completed', handleCompletion);
  aiWorker.on('failed', handleFailure);

  emailWorker.on('completed', handleCompletion);
  emailWorker.on('failed', handleFailure);

  scheduledWorker.on('completed', handleCompletion);
  scheduledWorker.on('failed', handleFailure);

  notificationWorker.on('completed', handleCompletion);
  notificationWorker.on('failed', handleFailure);

  // Render Health Check Dummy Server
  const PORT = Number(process.env.WORKER_PORT) || 8080;
  const healthServer = http.createServer((_req, res) => {
    res.writeHead(200);
    res.end('Worker is running');
  });

  healthServer.listen(PORT, '0.0.0.0', () => {
    workerLogger.info(`Health check server listening on port ${PORT}`);
  });
};

startWorkers();

const shutdown = async () => {
  workerLogger.warn('Shutting down workers...');
  try {
    if (aiWorker) await aiWorker.close();
    if (emailWorker) await emailWorker.close();
    if (scheduledWorker) await scheduledWorker.close();
    if (notificationWorker) await notificationWorker.close();
    await connection.quit();
    workerLogger.info('All workers and Redis connection closed cleanly.');
    process.exit(0);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    workerLogger.error({ error: message }, 'Error during graceful shutdown.');
    process.exit(1);
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
