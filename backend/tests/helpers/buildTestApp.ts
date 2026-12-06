import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyCookie from '@fastify/cookie';
import CustomError from '../../src/utils/customError';
import { sanitizeObject } from '../../src/utils/sanitize';
import { corsOriginHandler } from '../../src/utils/cors';
import { zodSchemaPlugin } from 'fastify-zod-schema';
import authRoutes from '../../src/routes/authRoutes';
import userRoutes from '../../src/routes/userRoutes';
import taskRoutes from '../../src/routes/taskRoutes';
import projectRoutes from '../../src/routes/projectRoutes';
import teamMemberRoutes from '../../src/routes/teamMemberRoutes';

export async function buildTestApp() {
  const app = Fastify({ logger: false });

  app.setErrorHandler((error: unknown, _request, reply) => {
    if (error instanceof CustomError) {
      return reply.status(error.statusCode).send({
        status: error.status,
        statusCode: error.statusCode,
        message: error.message,
      });
    }
    const errObj = error as { validation?: unknown; statusCode?: number; message?: string };
    if (errObj?.validation || errObj?.statusCode === 400) {
      return reply.status(400).send({
        status: 'fail',
        statusCode: 400,
        message: errObj.message || 'Validation failed.',
      });
    }
    return reply.status(errObj?.statusCode || 500).send({
      status: 'error',
      statusCode: errObj?.statusCode || 500,
      message: errObj?.message || 'An unexpected server error occurred.',
    });
  });

  await app.register(fastifyCookie);
  await app.register(fastifyCors, {
    origin: corsOriginHandler,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  });
  await app.register(zodSchemaPlugin);

  app.addHook('preHandler', async (request: FastifyRequest) => {
    if (request.body && typeof request.body === 'object') {
      request.body = sanitizeObject(request.body);
    }
  });

  app.decorateReply(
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

  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
  }));

  await app.register(authRoutes, { prefix: '/api/v2/auth' });
  await app.register(userRoutes, { prefix: '/api/v2/users' });
  await app.register(taskRoutes, { prefix: '/api/v2/tasks' });
  await app.register(projectRoutes, { prefix: '/api/v2/projects' });
  await app.register(teamMemberRoutes, { prefix: '/api/v2/team-members' });

  await app.ready();
  return app;
}
