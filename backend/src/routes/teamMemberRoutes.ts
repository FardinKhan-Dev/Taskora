import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import {
  getTeamMembers,
  getTeamInvites,
  getJoinedTeams,
  addTeamMember,
  acceptTeamInvite,
  declineOrCancelInvite,
  leaveTeam,
  removeTeamMember,
} from '../controllers/teamMemberController';
import { verifyJWT } from '../middleware/authMiddleware';
import {
  addTeamMemberSchema,
  inviteIdParamSchema,
  leaveTeamParamSchema,
  removeTeamMemberSchema,
} from '../utils/schemas/teamMemberSchema';

const teamMemberRoutes: FastifyPluginAsync = async (fastify: FastifyInstance) => {
  fastify.addHook('preHandler', verifyJWT);

  fastify.get('/', getTeamMembers);
  fastify.get('/invites', getTeamInvites);
  fastify.get('/joined', getJoinedTeams);

  fastify.post(
    '/',
    {
      schema: { body: addTeamMemberSchema },
    },
    addTeamMember
  );

  fastify.patch(
    '/invites/:inviteId/accept',
    {
      schema: { params: inviteIdParamSchema },
    },
    acceptTeamInvite
  );

  fastify.delete(
    '/invites/:inviteId',
    {
      schema: { params: inviteIdParamSchema },
    },
    declineOrCancelInvite
  );

  fastify.delete(
    '/leave/:ownerId',
    {
      schema: { params: leaveTeamParamSchema },
    },
    leaveTeam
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
