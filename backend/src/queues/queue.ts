import { Queue, type JobsOptions, type Job } from 'bullmq';
import { redisConfig } from '../config/redis';

export const QueueNames = {
  EMAIL: 'emailQueue',
  SCHEDULED: 'scheduledQueue',
  NOTIFICATION: 'notificationQueue',
  AI: 'aiQueue',
} as const;

export type QueueNameType = (typeof QueueNames)[keyof typeof QueueNames];

const queues: Record<string, Queue> = {};

export const getQueue = (name: string): Queue => {
  if (!queues[name]) {
    queues[name] = new Queue(name, { connection: redisConfig });
  }
  return queues[name];
};

export const addJob = async <T = unknown>(
  queueName: string,
  jobName: string,
  data: T,
  opts?: JobsOptions
): Promise<Job<T>> => {
  if (process.env.NODE_ENV === 'test') {
    return { id: `test-${jobName}`, name: jobName, data } as unknown as Job<T>;
  }

  try {
    const queue = getQueue(queueName);
    const job = await queue.add(jobName, data, opts);
    return job;
  } catch (error) {
    console.warn(`Redis queue unavailable for ${queueName}:${jobName}, skipping background job:`, error);
    return null as unknown as Job<T>;
  }
};
