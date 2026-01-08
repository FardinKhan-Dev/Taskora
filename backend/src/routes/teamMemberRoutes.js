import { getTeamMembers, addTeamMember, removeTeamMember } from '../controllers/teamMemberController.js';
import { verifyJWT } from '../middleware/authMiddleware.js';
import { addTeamMemberSchema, removeTeamMemberSchema } from '../utils/schemas/teamMemberSchema.js'; 


const teamMemberRoutes = (fastify, _,) => {
    fastify.addHook('preHandler', verifyJWT);

    fastify.get('/', getTeamMembers);

    fastify.post('/', { 
        schema: { body: addTeamMemberSchema }
    }, addTeamMember);

    fastify.delete('/:memberId', {
        schema: { params: removeTeamMemberSchema }
    }, removeTeamMember);

};

export default teamMemberRoutes;