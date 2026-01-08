import { getIoInstance } from '../../plugins/socketio.plugin.js';

export const notificationProcessor = async (job) => {
    const { data } = job;
    const { userId, type, message } = data;
    

    const io = getIoInstance();

    if (!io) {
        throw new Error('Socket.IO instance not available.');
    }

    io.to(userId).emit('notification:new', {
        type: type || 'info',
        message: message,
        timestamp: new Date().toISOString()
    });

    console.log(`[NOTIFICATION WORKER] Sent toast to user ${userId}: ${message}`);
    
    return { status: 'Notification sent via Socket.IO.' };
};