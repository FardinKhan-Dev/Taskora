import { addJob, QueueNames } from './queue.js';
import { connection } from '../config/redis.js';
import { Queue } from 'bullmq';


export const scheduleTaskReminder = async (taskId, reminderTime, data) => {
    const delay = reminderTime.getTime() - Date.now();
    const jobId = `reminder:${taskId}`;

    if (delay <= 0) {
        console.warn(`Attempted to schedule reminder for Task ${taskId} in the past. Skipping.`);
        return null;
    }

    return addJob(
        QueueNames.SCHEDULED,
        'sendTaskReminder',
        data,
        { 
            delay: delay,
            jobId: jobId,
            attempts: 1,
            removeOnFail: true,
        }
    );
};


export const removeTaskReminder = async (taskId) => {
    const queue = new Queue(QueueNames.SCHEDULED, { connection }); 
    const jobId = `reminder:${taskId}`;
    const result = await queue.remove(jobId);

    if (result) {
        console.log(`Successfully cancelled scheduled reminder job: ${jobId}`);
    } else {
        console.log(`No scheduled job found to cancel with ID: ${jobId}`);
    }
    return result;
};