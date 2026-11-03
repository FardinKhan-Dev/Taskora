import type { FastifyInstance, FastifyPluginCallback } from 'fastify';
import {
  getProjectComments,
  createComment,
  updateComment,
  deleteComment,
} from '../controllers/commentController';
import { verifyJWT } from '../middleware/authMiddleware';
import { createCommentSchema } from '../utils/schemas/commentSchema';

const commentRoutes: FastifyPluginCallback = (fastify: FastifyInstance, _options, done) => {
  fastify.addHook('preHandler', verifyJWT);

  fastify.get('/:projectId/comments', getProjectComments);

  fastify.post(
    '/:projectId/comment',
    {
      schema: { body: createCommentSchema },
    },
    createComment
  );

  fastify.patch(
    '/:commentId',
    {
      schema: { body: createCommentSchema },
    },
    updateComment
  );

  fastify.delete('/:commentId', deleteComment);

  done();
};

export default commentRoutes;
