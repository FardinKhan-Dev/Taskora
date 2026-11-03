import { Server as SocketIOServer, type Socket } from 'socket.io';
import fp from 'fastify-plugin';
import cookie from 'cookie';
import { verifyToken, ACCESS_COOKIE_NAME } from '../services/jwtService';
import dotenv from 'dotenv';
import type { FastifyInstance } from 'fastify';

dotenv.config({ path: './.env' });

const AI_ANALYSIS_CHANNEL = 'AI_ANALYSIS_CHANNEL';

let ioInstance: SocketIOServer | undefined;

interface AuthenticatedSocket extends Socket {
  user?: any;
}

const socketioPlugin = async (fastify: FastifyInstance, _options: any) => {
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

  // AUTH middleware
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie;
      const cookies = rawCookie ? cookie.parse(rawCookie) : {};

      const token = cookies?.[ACCESS_COOKIE_NAME];
      if (!token) {
        console.warn('Socket.IO: No token found in cookies');
        return next(new Error('Unauthorized'));
      }

      const decoded = verifyToken(token, 'access');
      socket.user = decoded;
      console.log(`✅ Socket authenticated: User ${decoded.id}`);
      next();
    } catch (err: any) {
      console.error('❌ Socket auth failed:', err?.message || err);
      next(new Error('Unauthorized'));
    }
  });

  // CONNECTION event
  io.on('connection', (socket: AuthenticatedSocket) => {
    const userId = socket.user?.id;
    console.log(`✅ Socket connected: ${socket.id} (User: ${userId})`);

    if (userId) {
      socket.join(userId);
      console.log(`👤 User ${userId} automatically joined their personal room.`);
    }

    socket.on('joinProjects', (projectIds: string[]) => {
      console.log(
        `[DEBUG] Server received 'joinProjects'. Data type: ${typeof projectIds}. Value:`,
        projectIds
      );
      if (Array.isArray(projectIds)) {
        projectIds.forEach((pid) => socket.join(`project:${pid}`));
        console.log(
          `User ${userId} successfully joined rooms: ${projectIds.map((pid) => `project:${pid}`).join(', ')}`
        );
      } else {
        console.warn(`[DEBUG] 'joinProjects' received non-array data:`, projectIds);
      }
    });

    socket.on('leaveProject', (projectId: string) => {
      if (projectId) socket.leave(`project:${projectId}`);
    });

    socket.on('disconnect', () => {
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });

  fastify.ready(async () => {
    const currentIo = fastify.io;
    const redisSubscriber = fastify.redisSubscriber;

    if (!redisSubscriber) return;

    await redisSubscriber.subscribe(AI_ANALYSIS_CHANNEL);
    fastify.log.info(`Subscribed to Redis channel: ${AI_ANALYSIS_CHANNEL}`);

    redisSubscriber.on('message', (channel: string, message: string) => {
      if (channel === AI_ANALYSIS_CHANNEL) {
        try {
          const data = JSON.parse(message);
          const { userId, taskId, analysis } = data;

          currentIo?.to(userId).emit('task:analysis_complete', {
            taskId,
            analysis,
          });

          fastify.log.info(`Broadcasted AI analysis for Task ${taskId} to User ${userId}.`);
        } catch (error: any) {
          fastify.log.error(`Error processing Redis message: ${error?.message || error}`);
        }
      }
    });
  });

  fastify.addHook('onClose', (_instance, done) => {
    io.close();
    if (fastify.redisSubscriber) {
      fastify.redisSubscriber.unsubscribe(AI_ANALYSIS_CHANNEL);
      fastify.redisSubscriber.disconnect();
    }
    done();
  });
};

export const getIoInstance = (): SocketIOServer => {
  if (!ioInstance) throw new Error('Socket.IO not initialized yet.');
  return ioInstance;
};

export default fp(socketioPlugin);
