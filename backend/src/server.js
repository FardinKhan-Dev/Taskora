import Fastify from 'fastify';
import dotenv from 'dotenv';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyCookie from '@fastify/cookie';
import fastifyRateLimit from '@fastify/rate-limit';
import CustomError from './utils/customError.js';

dotenv.config();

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

// Security: Helmet to set security-related HTTP headers
server.register(fastifyHelmet);

// CORS: Configure Cross-Origin Resource Sharing
server.register(fastifyCors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
});

// Authentication: Cookie parser for handling JWT Refresh Tokens
server.register(fastifyCookie);

// Performance/Security: Rate Limiting
server.register(fastifyRateLimit, {
    max: 100,
    timeWindow: '1 minute',
});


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
    return reply.customResponse(this, statusCode, message, data);
}.bind(null, server.reply));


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