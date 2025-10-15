import { register, login, googleCallback, refreshedTokens, logout, sendVerificationEmail, verifyEmail, forgotPassword, resetPassword } from '../controllers/authController.js';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../utils/schemas/authSchemas.js';
import {verifyJWT} from '../middleware/authMiddleware.js';

const authRoutes = async (fastify, _,) => {
    fastify.post('/register', {
        schema: {
            body: registerSchema
        },
    config: { rateLimit: { max: 10, timeWindow: '5 minutes' } }
}, register);

    fastify.post('/sendVerification', { preHandler: [verifyJWT] }, sendVerificationEmail);

    fastify.get('/verifyEmail/:token', verifyEmail);

    fastify.post('/login', {
        schema: {
            body: loginSchema
        },
        config: {
            rateLimit: {
                max: 5,
                timeWindow: '1 minute',
            }
        }
    }, login);

    fastify.post('/refresh', {
        config: {
            rateLimit: {
                max: 10,
                timeWindow: '1 minute',
            }
        },
    }, refreshedTokens);

    fastify.post('/logout', logout);

    fastify.get('/google', (request, reply) => {
        fastify.googleOAuth2.generateAuthorizationUri((err, url) => {
            if (err) {
                reply.log.error(err, 'OAuth authorization URI generation failed');
                return reply.redirect(process.env.FRONTEND_URL + '/login?error=oauth_failed');
            }
            reply.redirect(url);
        });
    });

    fastify.get('/google/callback', googleCallback);


    fastify.post('/forgotPassword', {config: { rateLimit: { max: 3, timeWindow: '1 hour' } }, schema: { body: forgotPasswordSchema } }, forgotPassword);

    fastify.patch('/resetPassword/:token', { schema: { body: resetPasswordSchema } }, resetPassword);

};

export default authRoutes;