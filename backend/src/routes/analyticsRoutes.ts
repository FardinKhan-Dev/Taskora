import type { FastifyInstance, FastifyPluginCallback } from 'fastify';
import * as analyticsController from '../controllers/analyticsController';
import { verifyJWT } from '../middleware/authMiddleware';

const analyticsRoutes: FastifyPluginCallback = (fastify: FastifyInstance, _options, done) => {
  fastify.addHook('preHandler', verifyJWT);

  fastify.get('/personal', analyticsController.getPersonalAnalytics);
  fastify.post(
    '/personal/trigger',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 hour',
        },
      },
    },
    analyticsController.triggerPersonalAnalysis
  );

  fastify.get('/project/:projectId', analyticsController.getProjectAnalytics);
  fastify.post(
    '/project/:projectId/trigger',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 hour',
        },
      },
    },
    analyticsController.triggerProjectAnalysis
  );

  done();
};

export default analyticsRoutes;
