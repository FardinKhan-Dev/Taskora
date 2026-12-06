import mongoose from 'mongoose';
import Project from '../models/ProjectModel';
import Task from '../models/TaskModel';
import ProjectMember from '../models/ProjectMemberModel';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import { getIoInstance } from '../plugins/socketio.plugin';
import {
  getCache,
  setCache,
  getProjectKey,
  deleteCache,
  getProjectTasksKey,
  getUserProjectsKey,
} from '../services/cacheService';
import type { FastifyRequest, FastifyReply } from 'fastify';

export const checkProjectAdmin = async (projectId: string, userId: string | object) => {
  const member = await ProjectMember.findOne({ project: projectId, user: userId });
  if (!member || (member.role !== 'Owner' && member.role !== 'Admin')) {
    throw CustomError.Forbidden('Access denied. Only project owners and admins can perform this action.');
  }
  return member;
};

export const getAllProjects = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const cacheKey = getUserProjectsKey(userId);
  const cachedProjects = await getCache<unknown[]>(cacheKey);
  if (cachedProjects) {
    return customResponse(
      reply,
      200,
      `${cachedProjects.length} projects retrieved from cache.`,
      { projects: cachedProjects }
    );
  }

  const memberships = await ProjectMember.find({ user: userId })
    .populate({
      path: 'project',
      select: 'name description createdAt',
    })
    .select('role project status');

  interface PopulatedProjectDoc {
    _id: mongoose.Types.ObjectId;
    toJSON: () => Record<string, unknown>;
  }

  const projectsWithRole: Array<Record<string, unknown> & { userRole: string; _id: string }> =
    memberships
      .filter((m) => Boolean(m.project))
      .map((m) => {
        const proj = m.project as unknown as PopulatedProjectDoc;
        return {
          ...proj.toJSON(),
          userRole: m.role,
          _id: proj._id.toString(),
        };
      });

  const projectIds = projectsWithRole.map((p) => p._id);

  const memberCounts = await ProjectMember.aggregate([
    { $match: { project: { $in: projectIds.map((id) => new mongoose.Types.ObjectId(id)) } } },
    {
      $group: {
        _id: '$project',
        count: { $sum: 1 },
      },
    },
  ]);

  const projects = projectsWithRole.map((project) => {
    const countData = memberCounts.find((mc) => mc._id.toString() === project._id);
    return {
      ...project,
      membersCount: countData ? countData.count : 1,
    };
  });

  await setCache(cacheKey, projects);

  return customResponse(reply, 200, `${projects.length} projects retrieved.`, { projects });
};

export const getProject = async (request: FastifyRequest, reply: FastifyReply) => {
  const projectId = (request.params as { id: string }).id;
  const userId = request.user._id;
  const cacheKey = getProjectKey(projectId);

  const cachedData = await getCache(cacheKey);
  if (cachedData) {
    const member =
      request.projectMember ||
      (await ProjectMember.findOne({ project: projectId, user: userId }));
    return customResponse(reply, 200, 'Project retrieved from cache.', {
      project: { ...cachedData, userRole: member?.role },
    });
  }

  const project = await Project.findById(projectId);
  if (!project) {
    throw CustomError.NotFound('Project not found.');
  }

  const member =
    request.projectMember ||
    (await ProjectMember.findOne({ project: projectId, user: userId }));

  const projectData = { ...project.toJSON(), userRole: member?.role };

  await setCache(cacheKey, project.toJSON());

  return customResponse(reply, 200, 'Project retrieved.', { project: projectData });
};

export const createProject = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const { name, description } = request.body as { name: string; description?: string };

  const project = await Project.create({
    name,
    description,
    owner: userId,
  });

  await ProjectMember.create({
    project: project._id,
    user: userId,
    role: 'Owner',
  });

  await deleteCache(getUserProjectsKey(userId));

  return customResponse(
    reply,
    201,
    'Project created successfully.',
    { project: { ...project.toJSON(), userRole: 'Owner' } }
  );
};

export const updateProject = async (request: FastifyRequest, reply: FastifyReply) => {
  const project = request.project;

  const updatedProject = await Project.findByIdAndUpdate(
    project._id,
    request.body as Record<string, unknown>,
    { new: true, runValidators: true }
  );

  if (!updatedProject) {
    throw CustomError.NotFound('Project not found.');
  }

  await deleteCache(getProjectKey(project._id));
  await deleteCache(getUserProjectsKey(request.user._id));

  const io = getIoInstance();
  const projectRoom = `project:${project._id}`;
  io.to(projectRoom).emit('projectUpdated', project.toObject());

  return customResponse(reply, 200, 'Project updated successfully.', { project: updatedProject });
};

export const deleteProject = async (request: FastifyRequest, reply: FastifyReply) => {
  const project = request.project;
  const projectId = project._id;
  const userId = request.user._id;

  await ProjectMember.deleteMany({ project: projectId });
  await Task.deleteMany({ project: projectId });
  const deletedProject = await Project.findByIdAndDelete(projectId);

  if (!deletedProject) {
    throw CustomError.NotFound('Project not found or already deleted.');
  }

  await deleteCache(getProjectKey(projectId));
  await deleteCache(getProjectTasksKey(projectId));
  await deleteCache(getUserProjectsKey(userId));

  const io = getIoInstance();
  const projectRoom = `project:${projectId}`;
  io.to(projectRoom).emit('projectDeleted', deletedProject.toObject());

  return customResponse(reply, 204, 'Project deleted successfully.', null);
};
