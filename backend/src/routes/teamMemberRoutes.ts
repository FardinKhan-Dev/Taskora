import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
} from '../controllers/teamMemberController';
import { verifyJWT } from '../middleware/authMiddleware';
import {
  addTeamMemberSchema,
  removeTeamMemberSchema,
} from '../utils/schemas/teamMemberSchema';

const teamMemberRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.addHook('preHandler', verifyJWT);

  fastify.get('/', getTeamMembers);

  fastify.post(
    '/',
    {
      schema: { body: addTeamMemberSchema },
    },
    addTeamMember
  );

  fastify.delete(
    '/:memberId',
    {
      schema: { params: removeTeamMemberSchema },
    },
    removeTeamMember
  );
};

export default teamMemberRoutes;
