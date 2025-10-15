import { addJob, QueueNames } from '../queue.utility.js'; 

export const reminderProcessor = async (job) => {
    const { name, data } = job;
    
    switch (name) {
        case 'sendTaskReminder':
            console.log(`[REMINDER WORKER] Task ID ${data.taskId} is now due. Triggering notifications.`);
            
            const recipientId = data.recipientId;

            await addJob(
                QueueNames.NOTIFICATION,
                'sendToast',
                {
                    userId: recipientId,
                    type: 'warning',
                    message: `Reminder: Task "${data.taskTitle}" is due NOW!`,
                }
            );

            return { status: 'Reminder processed and notification queued.' };
            
        default:
            throw new Error(`Unknown job name in scheduledQueue: ${name}`);
    }
};