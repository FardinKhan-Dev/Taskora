import type { FastifyInstance, FastifyPluginCallback } from 'fastify';
import { verifyJWT, restrictTo } from '../middleware/authMiddleware';
import {
  getUser,
  updateUser,
  uploadAvatar,
  deleteAccount,
} from '../controllers/userController';
import { updateProfileSchema } from '../utils/schemas/userSchema';
import customResponse from '../utils/customResponse';
import CustomError from '../utils/customError';
import User from '../models/UserModel';

const userRoutes: FastifyPluginCallback = (fastify: FastifyInstance, _options, done) => {
  fastify.addHook('preHandler', verifyJWT);

  fastify.get('/user', getUser);

  fastify.patch(
    '/update-user',
    {
      schema: {
        body: updateProfileSchema,
      },
    },
    updateUser
  );

  fastify.patch('/avatar', uploadAvatar);

  fastify.delete('/delete-account', deleteAccount);

  fastify.patch(
    '/changeRole/:userId',
    {
      preHandler: [restrictTo('Owner')],
    },
    async (request, reply) => {
      const { role } = (request.body as { role?: string }) || {};
      const { userId } = (request.params as { userId?: string }) || {};
      const updatedUser = await User.findByIdAndUpdate(userId, { role }, { new: true });
      if (!updatedUser) throw CustomError.NotFound('User not found.');
      return customResponse(reply, 200, 'User role updated.', { user: updatedUser });
    }
  );

  done();
};

export default userRoutes;
