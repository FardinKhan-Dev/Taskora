import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  register,
  login,
  googleCallback,
  refreshedTokens,
  logout,
  sendVerificationEmail,
  verifyEmail,
  forgotPassword,
  resetPassword,
  changePassword,
} from '../controllers/authController';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetForgotPasswordSchema,
  changePasswordSchema,
} from '../utils/schemas/authSchemas';
import { verifyJWT } from '../middleware/authMiddleware';

const authRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.post(
    '/register',
    {
      schema: {
        body: registerSchema,
      },
      config: { rateLimit: { max: 10, timeWindow: '5 minutes' } },
    },
    register
  );

  fastify.post('/sendVerification', { preHandler: [verifyJWT] }, sendVerificationEmail);

  fastify.get('/verifyEmail/:token', verifyEmail);

  fastify.post(
    '/login',
    {
      schema: {
        body: loginSchema,
      },
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 minute',
        },
      },
    },
    login
  );

  fastify.post(
    '/refresh',
    {
      config: {
        rateLimit: {
          max: 10,
          timeWindow: '1 minute',
        },
      },
    },
    refreshedTokens
  );

  fastify.post('/logout', logout);

  fastify.get('/google', async (request, reply) => {
    try {
      const url = await (fastify as any).googleOAuth2.generateAuthorizationUri(request, reply);
      reply.redirect(url);
    } catch (err) {
      reply.log.error(err, 'OAuth authorization URI generation failed');
      reply.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_failed`);
    }
  });

  fastify.get('/google/callback', googleCallback);

  fastify.post(
    '/forgotPassword',
    {
      config: { rateLimit: { max: 3, timeWindow: '1 hour' } },
      schema: { body: forgotPasswordSchema },
    },
    forgotPassword
  );

  fastify.patch(
    '/resetPassword/:token',
    { schema: { body: resetForgotPasswordSchema } },
    resetPassword
  );

  fastify.patch(
    '/changePassword',
    { preHandler: [verifyJWT], schema: { body: changePasswordSchema } },
    changePassword
  );
};

export default authRoutes;
