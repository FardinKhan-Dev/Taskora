import { Queue } from 'bullmq';
import { connection, redisConfig } from '../config/redis.js';



export const QueueNames = {
    EMAIL: 'emailQueue',
    SCHEDULED: 'scheduledQueue',
    NOTIFICATION: 'notificationQueue',
    AI: 'aiQueue'
};


const queues = {};


const getQueue = (name) => {
    if (!queues[name]) {
        queues[name] = new Queue(name, { connection: redisConfig });
    }
    return queues[name];
};


export const addJob = async (queueName, jobName, data, opts) => {
    const queue = getQueue(queueName);

    try {
        const job = await queue.add(jobName, data, opts);
        console.log(`Job ${job.id} added to ${queueName}: ${jobName}`);
        return job;
    } catch (error) {
        console.error(`Error adding job to ${queueName}:`, error);
        throw error;
    }
};