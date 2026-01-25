import { Worker } from 'bullmq';
import pino from 'pino';
import dotenv from 'dotenv';
import http from 'http';
import { connectWorkerDB } from './config/db.worker.js';
import { connection, redisConfig } from './config/redis.js';

dotenv.config({ path: './.env' });

import { QueueNames } from './queues/queue.js';
import { aiProcessor } from './queues/processors/ai.processor.js';
import { emailProcessor } from './queues/processors/email.processor.js';
import { reminderProcessor } from './queues/processors/reminder.processor.js';
import { notificationProcessor } from './queues/processors/notification.processor.js';

const isDev = process.env.NODE_ENV !== 'production';
const workerLogger = pino({
    name: 'bullmq-worker',
    level: 'info',
    transport: isDev ? {
        target: 'pino-pretty',
        options: {
            translateTime: 'SYS:HH:MM:ss Z',
            ignore: 'pid,hostname,name'
        }
    } : undefined,
});

await connection.ping();

const defaultJobOptions = {
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
    attempts: 3,
    backoff: {
        type: 'exponential',
        delay: 5000,
    }
};

const startWorkers = async () => {

    await connectWorkerDB();

    workerLogger.info('BullMQ Worker starting and connected to Redis.');

    const aiWorker = new Worker(QueueNames.AI, aiProcessor, {
        connection: redisConfig,
        concurrency: 2,
        defaultJobOptions
    });

    const emailWorker = new Worker(QueueNames.EMAIL, emailProcessor, {
        connection: redisConfig,
        concurrency: 5,
        defaultJobOptions
    });

    const scheduledWorker = new Worker(QueueNames.SCHEDULED, reminderProcessor, {
        connection: redisConfig,
        concurrency: 1,
    });

    const notificationWorker = new Worker(QueueNames.NOTIFICATION, notificationProcessor, {
        connection: redisConfig,
        concurrency: 10,
        defaultJobOptions
    });



    const handleCompletion = (job) => {
        workerLogger.info({ jobId: job.id, jobName: job.name, queue: job.queue.name, result: job.returnvalue }, 'Job completed successfully.');
    };

    const handleFailure = (job, err) => {
        workerLogger.error({
            jobId: job.id,
            jobName: job.name,
            queue: job.queue.name,
            error: err.message,
            attemptsMade: job.attemptsMade,
            stack: err.stack
        }, 'Job failed after all retries. Requires manual inspection.');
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
    const PORT = process.env.WORKER_PORT || 8080;
    const healthServer = http.createServer((req, res) => {
        res.writeHead(200);
        res.end('Worker is running');
    });

    healthServer.listen(PORT, '0.0.0.0', () => {
        workerLogger.info(`Health check server listening on port ${PORT}`);
    });
}

startWorkers()



const shutdown = async () => {
    workerLogger.warn('Shutting down workers...');
    try {
        await aiWorker.close();
        await emailWorker.close();
        await scheduledWorker.close();
        await notificationWorker.close();
        await connection.quit();
        workerLogger.info('All workers and Redis connection closed cleanly.');
        process.exit(0);
    } catch (e) {
        workerLogger.error({ error: e.message }, 'Error during graceful shutdown.');
        process.exit(1);
    }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);