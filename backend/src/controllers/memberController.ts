import mongoose from 'mongoose';
import User from '../models/UserModel';
import Task from '../models/TaskModel';
import Project from '../models/ProjectModel';
import ProjectMember from '../models/ProjectMemberModel';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import { checkProjectAdmin } from './projectController';
import { getIoInstance } from '../plugins/socketio.plugin';
import {
  getCache,
  setCache,
  deleteCache,
  getUserProjectsKey,
  getProjectTasksListKey,
  getProjectKey,
  getProjectMembersListKey,
} from '../services/cacheService';
import type { FastifyRequest, FastifyReply } from 'fastify';

const checkProjectMember = async (projectId: string, userId: string | object) => {
  const member = await ProjectMember.findOne({
    project: projectId,
    user: userId,
  });

  if (!member) {
    throw CustomError.Forbidden('Access denied. You are not an active member of this project.');
  }
  return member;
};

export const getProjectMembers = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = request.params as { projectId: string };
  const userId = request.user._id;
  const cacheKey = getProjectMembersListKey(projectId);

  await checkProjectMember(projectId, userId);

  const cachedMembers = await getCache<unknown[]>(cacheKey);
  if (cachedMembers) {
    return customResponse(
      reply,
      200,
      `${cachedMembers.length} members retrieved from cache.`,
      {
        members: cachedMembers,
      }
    );
  }

  const members = await ProjectMember.find({ project: projectId })
    .populate('user', 'name email avatar')
    .select('user role status');

  const memberList = members.map((m) => {
    const populatedUser = m.user as unknown as { toJSON: () => unknown };
    return {
      id: m._id,
      user: populatedUser.toJSON(),
      role: m.role,
    };
  });

  await setCache(cacheKey, memberList);

  return customResponse(
    reply,
    200,
    `${memberList.length} members retrieved.`,
    { members: memberList }
  );
};

export const addMember = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = request.params as { projectId: string };
  const { memberUserId, email, role } = request.body as {
    memberUserId?: string;
    email?: string;
    role: string;
  };
  const requestorId = request.user._id;

  await checkProjectAdmin(projectId, requestorId);

  let invitedUser: { _id: mongoose.Types.ObjectId } | null = null;
  if (memberUserId) {
    const memberId = new mongoose.Types.ObjectId(memberUserId);
    invitedUser = await User.findById(memberId);
  } else if (email) {
    invitedUser = await User.findOne({ email: email.toLowerCase().trim() });
  }

  if (!invitedUser) {
    throw CustomError.NotFound('User not found.');
  }

  if (invitedUser._id.equals(requestorId)) {
    throw CustomError.BadRequest('Cannot add or modify your own membership via this route.');
  }

  const existingMember = await ProjectMember.findOne({
    project: projectId,
    user: invitedUser._id,
  });
  if (existingMember) {
    throw new CustomError('User is already a member of this project.', 409);
  }

  const member = await ProjectMember.create({
    project: projectId,
    user: invitedUser._id,
    role: role || 'Member',
  });

  await member.populate('user', 'name email avatar');
  await member.populate({
    path: 'project',
    select: 'name description status membersCount owner createdAt updatedAt',
  });

  await deleteCache(getUserProjectsKey(member.user._id));
  await deleteCache(getProjectKey(projectId));
  await deleteCache(getProjectMembersListKey(projectId));

  const membersCount = await ProjectMember.countDocuments({ project: projectId });
  const projectPayload = member.project
    ? { ...(member.project as unknown as { toJSON: () => Record<string, unknown> }).toJSON(), membersCount }
    : { _id: projectId, membersCount };

  const io = getIoInstance();
  const projectRoom = `project:${projectId}`;
  io.to(projectRoom).emit('memberJoined', {
    projectId,
    member,
    membersCount,
    addedBy: requestorId,
  });

  const targetRoom = member.user._id.toString();
  console.log(`🚀 Emitting 'projectInvitation' to user room: ${targetRoom}`);
  io.to(targetRoom).emit('projectInvitation', { member, project: projectPayload });

  return customResponse(reply, 201, 'Member added successfully.', { member });
};

export const updateMemberRole = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId, memberId } = request.params as { projectId: string; memberId: string };
  const { role } = request.body as { role: 'Owner' | 'Admin' | 'Member' | 'Viewer' };
  const requestorId = request.user._id;

  await checkProjectAdmin(projectId, requestorId);

  const member = await ProjectMember.findById(memberId);
  if (!member || !member.project.equals(projectId)) {
    throw CustomError.NotFound('Membership record not found.');
  }

  const project = await Project.findById(projectId);
  if (
    project &&
    project.owner.equals(member.user) &&
    member.role === 'Owner' &&
    role !== 'Owner'
  ) {
    throw CustomError.Forbidden(
      'Cannot demote the primary project owner without a full transfer process.'
    );
  }

  member.role = role;
  await member.save();

  await member.populate('user', 'name email avatar');
  await member.populate('project', 'name');

  await deleteCache(getUserProjectsKey(member.user._id));
  await deleteCache(getProjectKey(projectId));
  await deleteCache(getProjectMembersListKey(projectId));

  const io = getIoInstance();
  const projectRoom = `project:${projectId}`;
  io.to(projectRoom).emit('memberRoleChanged', { projectId, member, updatedBy: requestorId });
  io.to(member.user._id.toString()).emit('roleChanged', { member, projectId });

  return customResponse(reply, 200, 'Member role updated successfully.', { member });
};

export const removeMember = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId, memberId } = request.params as { projectId: string; memberId: string };
  const requestorId = request.user._id;

  await checkProjectAdmin(projectId, requestorId);

  const member = await ProjectMember.findById(memberId);
  if (!member || !member.project.equals(projectId)) {
    throw CustomError.NotFound('Membership record not found.');
  }

  const project = await Project.findById(projectId);
  if (project && project.owner.equals(member.user) && member.role === 'Owner') {
    throw CustomError.Forbidden(
      'Cannot remove the project owner. Must first transfer ownership.'
    );
  }

  if (member.user.equals(requestorId)) {
    throw CustomError.BadRequest("Use the dedicated 'leave project' route to remove yourself.");
  }

  await member.populate('user', 'name');
  await member.populate('project', 'name');

  await ProjectMember.findByIdAndDelete(memberId);

  await Task.updateMany(
    {
      project: projectId,
      assignedTo: member.user._id,
    },
    { $set: { assignedTo: null } }
  );

  await deleteCache(getUserProjectsKey(member.user._id));
  await deleteCache(getProjectKey(projectId));
  await deleteCache(getProjectTasksListKey(projectId));
  await deleteCache(getProjectMembersListKey(projectId));

  const membersCount = await ProjectMember.countDocuments({ project: projectId });

  const io = getIoInstance();
  const projectRoom = `project:${projectId}`;

  io.to(projectRoom).emit('memberLeft', {
    projectId,
    member,
    membersCount,
    removedBy: requestorId,
  });

  const targetRoom = member.user._id.toString();
  console.log(`🚀 Emitting 'memberRemoved' to user room: ${targetRoom}`);
  io.to(targetRoom).emit('memberRemoved', { member, project: member.project });

  return customResponse(reply, 204, 'Member removed successfully.', null);
};

export const leaveProject = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = request.params as { projectId: string };
  const userId = request.user._id;

  const member = await ProjectMember.findOne({ project: projectId, user: userId });
  if (!member) {
    throw CustomError.NotFound('You are not a member of this project.');
  }

  const project = await Project.findById(projectId);
  if (project && project.owner.equals(userId) && member.role === 'Owner') {
    throw CustomError.Forbidden(
      'Project owner cannot leave the project. Transfer ownership or delete the project instead.'
    );
  }

  await member.populate('user', 'name');
  await member.populate('project', 'name');

  await ProjectMember.findByIdAndDelete(member._id);

  await Task.updateMany(
    {
      project: projectId,
      assignedTo: userId,
    },
    { $set: { assignedTo: null } }
  );

  await deleteCache(getUserProjectsKey(userId));
  await deleteCache(getProjectKey(projectId));
  await deleteCache(getProjectTasksListKey(projectId));
  await deleteCache(getProjectMembersListKey(projectId));

  const membersCount = await ProjectMember.countDocuments({ project: projectId });

  const io = getIoInstance();
  if (io) {
    io.to(`project:${projectId}`).emit('memberLeft', {
      projectId,
      member,
      membersCount,
      removedBy: userId,
    });
  }

  return customResponse(reply, 200, 'You have left the project.', {});
};
