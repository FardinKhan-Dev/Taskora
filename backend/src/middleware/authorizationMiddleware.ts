import ProjectMember from '../models/ProjectMemberModel';
import Task from '../models/TaskModel';
import Project from '../models/ProjectModel';
import CustomError from '../utils/customError';
import type { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Middleware: Require specific project role
 */
export const requireProjectRole = (allowedRoles: string[]) => {
  return async (request: FastifyRequest, _reply?: FastifyReply): Promise<void> => {
    const { projectId, id } = (request.params as { projectId?: string; id?: string }) || {};
    const userId = request.user?._id;

    let actualProjectId: string | { toString(): string } | undefined = projectId;

    if (!actualProjectId && id) {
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
      user: userId,
    });

    if (!member) {
      throw CustomError.Forbidden('You are not a member of this project.');
    }

    if (!allowedRoles.includes(member.role)) {
      throw CustomError.Forbidden(
        `Access denied. Required role: ${allowedRoles.join(' or ')}`
      );
    }

    request.projectMember = member;
  };
};

/**
 * Middleware: Require resource ownership or project membership
 */
export const requireOwnership = (resourceType: 'task' | 'project') => {
  return async (request: FastifyRequest, _reply?: FastifyReply): Promise<void> => {
    const { id } = (request.params as { id?: string }) || {};
    const userId = request.user?._id;

    switch (resourceType) {
      case 'task': {
        const taskResource = await Task.findById(id);
        if (!taskResource) {
          throw CustomError.NotFound('Task not found.');
        }

        if (taskResource.project) {
          const member = await ProjectMember.findOne({
            project: taskResource.project,
            user: userId,
          });
          if (!member) {
            throw CustomError.Forbidden('Access denied. You are not a project member.');
          }
          request.projectMember = member;
        } else if (!taskResource.owner.equals(userId)) {
          throw CustomError.Forbidden('Access denied. You do not own this task.');
        }
        request.task = taskResource;
        break;
      }

      case 'project': {
        const projectResource = await Project.findById(id);
        if (!projectResource) {
          throw CustomError.NotFound('Project not found.');
        }

        const member = await ProjectMember.findOne({
          project: id,
          user: userId,
        });

        if (!member) {
          throw CustomError.Forbidden('Access denied. You are not a project member.');
        }

        request.projectMember = member;
        request.project = projectResource;
        break;
      }

      default:
        throw new Error(`Unknown resource type: ${resourceType}`);
    }
  };
};

/**
 * Middleware: Check if user can modify a task
 */
export const canModifyTask = async (
  request: FastifyRequest,
  _reply?: FastifyReply
): Promise<void> => {
  const { id } = (request.params as { id?: string }) || {};
  const userId = request.user?._id;

  const task = await Task.findById(id);
  if (!task) {
    throw CustomError.NotFound('Task not found.');
  }

  if (task.project) {
    const member = await ProjectMember.findOne({
      project: task.project,
      user: userId,
    });

    if (!member) {
      throw CustomError.Forbidden('You are not a project member.');
    }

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
    if (!task.owner.equals(userId)) {
      throw CustomError.Forbidden('You do not own this task.');
    }
  }

  request.task = task;
};

/**
 * Middleware: Check if user can delete a task
 */
export const canDeleteTask = async (
  request: FastifyRequest,
  _reply?: FastifyReply
): Promise<void> => {
  const { id } = (request.params as { id?: string }) || {};
  const userId = request.user?._id;

  const task = await Task.findById(id);
  if (!task) {
    throw CustomError.NotFound('Task not found.');
  }

  if (task.project) {
    const member = await ProjectMember.findOne({
      project: task.project,
      user: userId,
    });

    if (!member) {
      throw CustomError.Forbidden('You are not a project member.');
    }

    if (member.role !== 'Owner' && member.role !== 'Admin') {
      throw CustomError.Forbidden('Only project owners and admins can delete tasks.');
    }

    request.projectMember = member;
  } else {
    if (!task.owner.equals(userId)) {
      throw CustomError.Forbidden('You do not own this task.');
    }
  }

  request.task = task;
};

/**
 * Middleware: Verify project ownership (Owner role only)
 */
export const requireProjectOwner = async (
  request: FastifyRequest,
  _reply?: FastifyReply
): Promise<void> => {
  const { id } = (request.params as { id?: string }) || {};
  const userId = request.user?._id;

  const project = await Project.findById(id);
  if (!project) {
    throw CustomError.NotFound('Project not found.');
  }

  const member = await ProjectMember.findOne({
    project: id,
    user: userId,
  });

  if (!member || member.role !== 'Owner') {
    throw CustomError.Forbidden(
      'Access denied. Only the project owner can perform this action.'
    );
  }

  request.project = project;
  request.projectMember = member;
};
