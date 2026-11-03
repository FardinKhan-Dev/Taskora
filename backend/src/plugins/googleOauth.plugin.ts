import fp from 'fastify-plugin';
import fastifyOAuth2 from '@fastify/oauth2';
import type { FastifyInstance } from 'fastify';

interface GoogleOAuthOptions {
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_CALLBACK_URL?: string;
}

async function googleOAuthPlugin(fastify: FastifyInstance, opts: GoogleOAuthOptions) {
  fastify.register(fastifyOAuth2, {
    name: 'googleOAuth2',
    scope: ['profile', 'email'],
    credentials: {
      client: {
        id: opts.GOOGLE_CLIENT_ID || '',
        secret: opts.GOOGLE_CLIENT_SECRET || '',
      },
      auth: fastifyOAuth2.GOOGLE_CONFIGURATION,
    },
    callbackUri: opts.GOOGLE_CALLBACK_URL || '',
  });

  fastify.log.info('@fastify/oauth2 (Google) Plugin registered.');
}

export default fp(googleOAuthPlugin, {
  name: 'google-oauth-plugin',
  dependencies: ['@fastify/cookie'],
});
