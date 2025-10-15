import * as analyticsController from '../controllers/analyticsController.js';
import {verifyJWT} from '../middleware/authMiddleware.js'

const analyticsRoutes = (fastify, _, done) => {
    fastify.addHook('preHandler', verifyJWT);

    
    fastify.get('/personal', analyticsController.getPersonalAnalytics);
    fastify.post('/personal/trigger', {
        config: {
            rateLimit: {
                max: 5, 
                timeWindow: '1 hour'
            }
        }
    },
        analyticsController.triggerPersonalAnalysis);

    
    fastify.get('/project/:projectId', analyticsController.getProjectAnalytics);
    fastify.post('/project/:projectId/trigger', {
        config: {
            rateLimit: {
                max: 5, 
                timeWindow: '1 hour'
            }
        }
    },
        analyticsController.triggerProjectAnalysis);

    done();
};

export default analyticsRoutes;