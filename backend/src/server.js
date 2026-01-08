import Fastify from 'fastify';
import dotenv from 'dotenv';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyCookie from '@fastify/cookie';
import fastifyRateLimit from '@fastify/rate-limit';
import customResponse from './utils/customResponse.js';
import CustomError from './utils/customError.js';
import databaseConnector from './config/db.js';
import { redisConnector } from './plugins/redis.plugin.js';
import socketioPlugin from './plugins/socketio.plugin.js';
import { sanitizeObject } from './utils/sanitize.js';
import { zodSchemaPlugin } from 'fastify-zod-schema';
import googleOauthPlugin from './plugins/googleOauth.plugin.js';
import fastifyMultipart from '@fastify/multipart';

dotenv.config({ path: './.env' });



const server = Fastify({
    logger: true,
    errorHandler: (error, request, reply) => {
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
    }
});

// Authentication: Cookie parser for handling JWT Refresh Tokens
server.register(fastifyCookie);

// Security: Helmet to set security-related HTTP headers
server.register(fastifyHelmet);

// CORS: Configure Cross-Origin Resource Sharing
server.register(fastifyCors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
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
        files: 1
    }
});

// Validation: Zod for schema validation
server.register(zodSchemaPlugin);

//Sanitize incoming requests to prevent XSS
server.addHook('preHandler', async (request, reply) => {
    if (request.body && typeof request.body === 'object') {
        request.body = sanitizeObject(request.body);
    }
});


// Connect to MongoDB
await databaseConnector(server);

// Connect to Redis
await redisConnector(server)


// Google OAuth Plugin
server.register(googleOauthPlugin, {
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GOOGLE_CALLBACK_URL: process.env.GOOGLE_CALLBACK_URL
});

// Register Socket.IO Plugin
server.register(socketioPlugin);


server.get('/', async (request, reply) => {
    if (request.query.error === 'true') {
        throw CustomError.BadRequest('Simulated Bad Request Test.');
    }
    return reply.customResponse(200, 'API is running successfully', {
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development'
    });
});



// Add customResponse utility to reply object for easy access in routes
server.decorateReply('customResponse', function (statusCode, message, data = {}) {
    return this.status(statusCode)
        .send({
            status: 'success',
            statusCode,
            message,
            data
        });
});





// Register routes
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import teamMemberRoutes from './routes/teamMemberRoutes.js';


server.register(authRoutes, { prefix: '/api/v1/auth' });
server.register(userRoutes, { prefix: '/api/v1/users' });
server.register(taskRoutes, { prefix: '/api/v1/tasks' });
server.register(projectRoutes, { prefix: '/api/v1/projects' });
server.register(commentRoutes, { prefix: '/api/v1/comments' });
server.register(analyticsRoutes, { prefix: '/api/v1/analytics' });
server.register(teamMemberRoutes, { prefix: '/api/v1/team-members' })

// Health check endpoint for deployment platforms
server.get('/health', async (request, reply) => {
    return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    };
});

const start = async () => {
    const PORT = process.env.PORT || 3000;
    try {
        await server.listen({ port: PORT, host: '0.0.0.0' });
    } catch (err) {
        server.log.error(err);
        process.exit(1);
    }
};

start();