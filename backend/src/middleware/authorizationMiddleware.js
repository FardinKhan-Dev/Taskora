import ProjectMember from '../models/ProjectMemberModel.js';
import Task from '../models/TaskModel.js';
import Project from '../models/ProjectModel.js';
import CustomError from '../utils/customError.js';

/**
 * Middleware: Require specific project role
 * 
 * Checks if the user has one of the allowed roles in a project.
 * Works with routes that have :projectId param or fetches project from task/:id
 * 
 * @param {string[]} allowedRoles - Array of allowed roles (e.g., ['Owner', 'Admin'])
 * @returns {Function} Fastify middleware function
 * 
 * @example
 * // Route level usage
 * fastify.delete('/:id', {
 *   preHandler: [verifyJWT, requireProjectRole(['Owner', 'Admin'])]
 * }, deleteProject);
 */
export const requireProjectRole = (allowedRoles) => {
    return async (request, reply) => {
        const { projectId, id } = request.params;
        const userId = request.user._id;

        // Get projectId from params or from resource
        let actualProjectId = projectId;

        if (!actualProjectId && id) {
            // Try to get project from task/resource
            const task = await Task.findById(id).select('project');
            if (task?.project) {
                actualProjectId = task.project;
            }
        }

        if (!actualProjectId) {
            throw CustomError.BadRequest('Project ID not found.');
        }

        const member = await ProjectMember.findOne({
            project: actualProjectId,
            user: userId
        });

        if (!member) {
            throw CustomError.Forbidden('You are not a member of this project.');
        }

        if (!allowedRoles.includes(member.role)) {
            throw CustomError.Forbidden(
                `Access denied. Required role: ${allowedRoles.join(' or ')}`
            );
        }

        // Attach to request for use in controller
        request.projectMember = member;
    };
};

/**
 * Middleware: Require resource ownership or project membership
 * 
 * Verifies that the user either owns the resource or is a member of the associated project.
 * Fetches the resource and attaches it to the request object.
 * 
 * @param {string} resourceType - Type of resource ('task' or 'project')
 * @returns {Function} Fastify middleware function
 * 
 * @example
 * // Route level usage
 * fastify.get('/:id', {
 *   preHandler: [verifyJWT, requireOwnership('task')]
 * }, getTask);
 */
export const requireOwnership = (resourceType) => {
    return async (request, reply) => {
        const { id } = request.params;
        const userId = request.user._id;

        let resource;

        switch (resourceType) {
            case 'task':
                resource = await Task.findById(id);
                if (!resource) {
                    throw CustomError.NotFound('Task not found.');
                }

                // Allow owner or project members
                if (resource.project) {
                    const member = await ProjectMember.findOne({
                        project: resource.project,
                        user: userId
                    });
                    if (!member) {
                        throw CustomError.Forbidden('Access denied. You are not a project member.');
                    }
                    request.projectMember = member;
                } else if (!resource.owner.equals(userId)) {
                    throw CustomError.Forbidden('Access denied. You do not own this task.');
                }
                break;

            case 'project':
                resource = await Project.findById(id);
                if (!resource) {
                    throw CustomError.NotFound('Project not found.');
                }

                // Check project membership
                const member = await ProjectMember.findOne({
                    project: id,
                    user: userId
                });

                if (!member) {
                    throw CustomError.Forbidden('Access denied. You are not a project member.');
                }

                request.projectMember = member;
                break;

            default:
                throw new Error(`Unknown resource type: ${resourceType}`);
        }

        // Attach resource to request
        request[resourceType] = resource;
    };
};

/**
 * Middleware: Check if user can modify a task
 * 
 * Allows modification if:
 * - Personal task: User is the owner
 * - Project task: User is Owner, Admin, or the assigned person
 * 
 * @returns {Function} Fastify middleware function
 * 
 * @example
 * // Route level usage
 * fastify.patch('/:id', {
 *   preHandler: [verifyJWT, canModifyTask]
 * }, updateTask);
 */
export const canModifyTask = async (request, reply) => {
    const { id } = request.params;
    const userId = request.user._id;

    const task = await Task.findById(id);
    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }

    if (task.project) {
        const member = await ProjectMember.findOne({
            project: task.project,
            user: userId
        });

        if (!member) {
            throw CustomError.Forbidden('You are not a project member.');
        }

        // Allow: Owner, Admin, or Assignee
        const canModify =
            member.role === 'Owner' ||
            member.role === 'Admin' ||
            task.assignedTo?.equals(userId);

        if (!canModify) {
            throw CustomError.Forbidden(
                'Only project owners, admins, and assignees can modify tasks.'
            );
        }

        request.projectMember = member;
    } else {
        // Personal task - must be owner
        if (!task.owner.equals(userId)) {
            throw CustomError.Forbidden('You do not own this task.');
        }
    }

    // Attach task to request to avoid duplicate queries in controller
    request.task = task;
};

/**
 * Middleware: Check if user can delete a task
 * 
 * Allows deletion if:
 * - Personal task: User is the owner
 * - Project task: User is Owner or Admin
 * 
 * @returns {Function} Fastify middleware function
 * 
 * @example
 * // Route level usage
 * fastify.delete('/:id', {
 *   preHandler: [verifyJWT, canDeleteTask]
 * }, deleteTask);
 */
export const canDeleteTask = async (request, reply) => {
    const { id } = request.params;
    const userId = request.user._id;

    const task = await Task.findById(id);
    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }

    if (task.project) {
        const member = await ProjectMember.findOne({
            project: task.project,
            user: userId
        });

        if (!member) {
            throw CustomError.Forbidden('You are not a project member.');
        }

        // Only Owner and Admin can delete
        if (member.role !== 'Owner' && member.role !== 'Admin') {
            throw CustomError.Forbidden(
                'Only project owners and admins can delete tasks.'
            );
        }

        request.projectMember = member;
    } else {
        // Personal task - must be owner
        if (!task.owner.equals(userId)) {
            throw CustomError.Forbidden('You do not own this task.');
        }
    }

    // Attach task to request
    request.task = task;
};

/**
 * Middleware: Verify project ownership (Owner role only)
 * 
 * Ensures only the project owner can perform the action.
 * 
 * @returns {Function} Fastify middleware function
 * 
 * @example
 * // Route level usage
 * fastify.delete('/:id', {
 *   preHandler: [verifyJWT, requireProjectOwner]
 * }, deleteProject);
 */
export const requireProjectOwner = async (request, reply) => {
    const { id } = request.params;
    const userId = request.user._id;

    const project = await Project.findById(id);
    if (!project) {
        throw CustomError.NotFound('Project not found.');
    }

    const member = await ProjectMember.findOne({
        project: id,
        user: userId
    });

    if (!member || member.role !== 'Owner') {
        throw CustomError.Forbidden(
            'Access denied. Only the project owner can perform this action.'
        );
    }

    request.project = project;
    request.projectMember = member;
};
