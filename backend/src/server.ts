import dns from 'dns';
import net from 'net';
dns.setDefaultResultOrder('ipv4first');
if (typeof net.setDefaultAutoSelectFamily === 'function') {
  net.setDefaultAutoSelectFamily(false);
}

import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import dotenv from 'dotenv';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyCookie from '@fastify/cookie';
import fastifyRateLimit from '@fastify/rate-limit';
import CustomError from './utils/customError';
import databaseConnector from './config/db';
import { redisConnector } from './plugins/redis.plugin';
import socketioPlugin from './plugins/socketio.plugin';
import { sanitizeObject } from './utils/sanitize';
import { corsOriginHandler } from './utils/cors';
import { zodSchemaPlugin } from 'fastify-zod-schema';
import googleOauthPlugin from './plugins/googleOauth.plugin';
import fastifyMultipart from '@fastify/multipart';

import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import taskRoutes from './routes/taskRoutes';
import projectRoutes from './routes/projectRoutes';
import commentRoutes from './routes/commentRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import teamMemberRoutes from './routes/teamMemberRoutes';

dotenv.config({ path: './.env' });

const server = Fastify({
  logger: true,
});

server.setErrorHandler((error: unknown, _request, reply) => {
  if (error instanceof CustomError) {
    return reply.status(error.statusCode).send({
      status: error.status,
      statusCode: error.statusCode,
      message: error.message,
    });
  }
  server.log.error(error);
  return reply.status(500).send({
    status: 'error',
    statusCode: 500,
    message: 'An unexpected server error occurred.',
  });
});

// Authentication: Cookie parser for handling JWT Refresh Tokens
server.register(fastifyCookie);

// Security: Helmet to set security-related HTTP headers
server.register(fastifyHelmet);

// CORS: Configure Cross-Origin Resource Sharing
server.register(fastifyCors, {
  origin: corsOriginHandler,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
});

// Performance/Security: Rate Limiting
server.register(fastifyRateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

// File Uploads: Multipart for handling form data
server.register(fastifyMultipart, {
  limits: {
    fileSize: 5000000,
    files: 1,
  },
});

// Validation: Zod for schema validation
server.register(zodSchemaPlugin);

// Sanitize incoming requests to prevent XSS
server.addHook('preHandler', async (request: FastifyRequest) => {
  if (request.body && typeof request.body === 'object') {
    request.body = sanitizeObject(request.body);
  }
});

// Add customResponse utility to reply object for easy access in routes
server.decorateReply(
  'customResponse',
  function (this: FastifyReply, statusCode: number, message: string, data: unknown = {}) {
    return this.status(statusCode).send({
      status: 'success',
      statusCode,
      message,
      data,
    });
  }
);

// Connect to MongoDB
await databaseConnector(server);

// Connect to Redis
await redisConnector(server);

// Google OAuth Plugin
server.register(googleOauthPlugin, {
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL,
});

// Register Socket.IO Plugin
server.register(socketioPlugin);

server.get('/', async (request: FastifyRequest, reply: FastifyReply) => {
  const query = request.query as Record<string, unknown> | undefined;
  if (query?.error === 'true') {
    throw CustomError.BadRequest('Simulated Bad Request Test.');
  }
  return reply.customResponse(200, 'API is running successfully', {
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Register routes
server.register(authRoutes, { prefix: '/api/v2/auth' });
server.register(userRoutes, { prefix: '/api/v2/users' });
server.register(taskRoutes, { prefix: '/api/v2/tasks' });
server.register(projectRoutes, { prefix: '/api/v2/projects' });
server.register(commentRoutes, { prefix: '/api/v2/comments' });
server.register(analyticsRoutes, { prefix: '/api/v2/analytics' });
server.register(teamMemberRoutes, { prefix: '/api/v2/team-members' });

// Health check endpoint for deployment platforms
server.get('/health', async () => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  };
});

const start = async () => {
  const PORT = Number(process.env.PORT) || 3000;
  try {
    await server.listen({ port: PORT, host: '0.0.0.0' });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
