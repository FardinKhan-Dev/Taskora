import { Server as SocketIOServer } from 'socket.io';
import fp from 'fastify-plugin';
import cookie from 'cookie';
import { verifyToken, ACCESS_COOKIE_NAME } from '../services/jwtService.js';
import User from '../models/UserModel.js';
import CustomError from '../utils/customError.js';
import dotenv from 'dotenv';

dotenv.config({ path: './.env' });

const AI_ANALYSIS_CHANNEL = 'AI_ANALYSIS_CHANNEL';

let ioInstance;

const socketioPlugin = async (fastify, options) => {
  const io = new SocketIOServer(fastify.server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  fastify.decorate('io', io);
  ioInstance = io;

  // ✅ AUTH middleware
  io.use(async (socket, next) => {
    try {
      const cookies = socket.handshake.headers.cookie
        ? cookie.parse(socket.handshake.headers.cookie)
        : {};

      const token = cookies?.[ACCESS_COOKIE_NAME];
      if (!token) {
        console.warn('Socket.IO: No token found in cookies');
        return next(new Error('Unauthorized'));
      }

      const decoded = verifyToken(token, 'access');
      // const user = await User.findById(decoded.id).select('name email role avatar preferences');
      // if (!user) {
      //   console.warn('Socket.IO: User not found for token');
      //   return next(new Error('Unauthorized'));
      // }

      socket.user = decoded; // attach full user
      console.log(`✅ Socket authenticated: User ${decoded.id}`);
      next();
    } catch (err) {
      console.error('❌ Socket auth failed:', err.message);
      next(new Error('Unauthorized'));
    }
  });

  // ✅ CONNECTION event
  io.on('connection', (socket) => {
    const userId = socket.user.id;
    console.log(`✅ Socket connected: ${socket.id} (User: ${userId})`);

    if (userId) {
    socket.join(userId);
    console.log(`👤 User ${userId} automatically joined their personal room.`);
  }


    socket.on('joinProjects', (projectIds) => {
      console.log(`[DEBUG] Server received 'joinProjects'. Data type: ${typeof projectIds}. Value:`, projectIds);
      if (Array.isArray(projectIds)) {
        projectIds.forEach((pid) => socket.join(`project:${pid}`));
        console.log(`User ${userId} successfully joined rooms: ${projectIds.map(pid => `project:${pid}`).join(', ')}`)
      } else {
        console.warn(`[DEBUG] 'joinProjects' received non-array data:`, projectIds);
      }
    });

    socket.on('leaveProject', (projectId) => {
      if (projectId) socket.leave(`project:${projectId}`);
    });

    socket.on('disconnect', () => {
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });


  fastify.ready(async () => {
        const io = fastify.io;
        const redisSubscriber = fastify.redisSubscriber;

        await redisSubscriber.subscribe(AI_ANALYSIS_CHANNEL);
        fastify.log.info(`Subscribed to Redis channel: ${AI_ANALYSIS_CHANNEL}`);

        redisSubscriber.on('message', (channel, message) => {
            if (channel === AI_ANALYSIS_CHANNEL) {
                try {
                    const data = JSON.parse(message);
                    const { userId, taskId, analysis } = data;

                    io.to(userId).emit('task:analysis_complete', {
                        taskId,
                        analysis
                    });

                    fastify.log.info(`Broadcasted AI analysis for Task ${taskId} to User ${userId}.`);

                } catch (error) {
                    fastify.log.error(`Error processing Redis message: ${error.message}`);
                }
            }
        });
    });

  fastify.addHook('onClose', (instance, done) => {
    io.close();
    if (fastify.redisSubscriber) {
             fastify.redisSubscriber.unsubscribe(AI_ANALYSIS_CHANNEL);
             fastify.redisSubscriber.disconnect();
        }
    done();
  });
};

export const getIoInstance = () => {
  if (!ioInstance) throw new Error('Socket.IO not initialized yet.');
  return ioInstance;
};

export default fp(socketioPlugin);
