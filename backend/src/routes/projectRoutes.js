import {
    getAllProjects,
    getProject,
    createProject,
    updateProject,
    deleteProject,
} from '../controllers/projectController.js';

import {
    addMember,
    updateMemberRole,
    removeMember,
    getProjectMembers
} from '../controllers/memberController.js';

import { verifyJWT } from '../middleware/authMiddleware.js';
import {
    requireOwnership,
    requireProjectOwner
} from '../middleware/authorizationMiddleware.js';
import {
    createProjectSchema,
    updateProjectSchema,
    addMemberSchema,
    updateMemberRoleSchema
} from '../utils/schemas/projectSchema.js';



const projectRoutes = (fastify, options, done) => {
    fastify.addHook('preHandler', verifyJWT);

    fastify.get('/', getAllProjects);

    fastify.post('/', {
        schema: { body: createProjectSchema }
    }, createProject);


    fastify.get('/:id', {
        preHandler: [requireOwnership('project')]
    }, getProject);

    fastify.patch('/:id', {
        preHandler: [requireOwnership('project')],
        schema: { body: updateProjectSchema }
    }, updateProject);

    fastify.delete('/:id', {
        preHandler: [requireProjectOwner]
    }, deleteProject);

    fastify.get('/:projectId/members', getProjectMembers);

    fastify.post('/:projectId/members', {
        schema: { body: addMemberSchema }
    }, addMember);


    fastify.patch('/:projectId/members/:memberId', {
        schema: { body: updateMemberRoleSchema }
    }, updateMemberRole);

    fastify.delete('/:projectId/members/:memberId', removeMember);


    done();
};

export default projectRoutes;