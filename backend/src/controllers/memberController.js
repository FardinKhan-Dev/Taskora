import mongoose from 'mongoose';
import User from '../models/UserModel.js';
import Task from '../models/TaskModel.js';
import Project from '../models/ProjectModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { checkProjectAdmin } from './projectController.js';
import { getIoInstance } from '../plugins/socketio.plugin.js';
import { getCache, setCache, deleteCache, getUserProjectsKey, getProjectTasksListKey, getProjectKey, getProjectMembersListKey } from '../services/cacheService.js';

const checkProjectMember = async (projectId, userId) => {
    const member = await ProjectMember.findOne({
        project: projectId,
        user: userId,
    });

    if (!member) {
        throw CustomError.Forbidden('Access denied. You are not an active member of this project.');
    }
    return member;
};

const getProjectMembers = async (request, reply) => {
    const { projectId } = request.params;
    const userId = request.user._id;
    const cacheKey = getProjectMembersListKey(projectId);

    await checkProjectMember(projectId, userId);

    const cachedMembers = await getCache(cacheKey);
    if (cachedMembers) {
        return customResponse(reply, 200, `${cachedMembers.length} members retrieved from cache.`, {
            members: cachedMembers
        });
    }

    const members = await ProjectMember.find({ project: projectId })
        .populate('user', 'name email avatar')
        .select('user role status');

    const memberList = members.map(m => ({
        id: m._id,
        user: m.user.toJSON(),
        role: m.role,
    }));

    await setCache(cacheKey, memberList);

    return customResponse(
        reply,
        200,
        `${memberList.length} members retrieved.`,
        { members: memberList }
    );
};

const addMember = async (request, reply) => {
    const projectId = request.params.projectId;
    const { memberUserId, role } = request.body;
    const requestorId = request.user._id;

    await checkProjectAdmin(projectId, requestorId);

    const memberId = new mongoose.Types.ObjectId(memberUserId)

    const invitedUser = await User.findOne(memberId);
    if (!invitedUser) {
        // In Future, send an invite email here instead of throwing 404
        throw CustomError.NotFound(`User not found.`);
    }

    if (invitedUser._id.equals(requestorId)) {
        throw CustomError.BadRequest('Cannot add or modify your own membership via this route.');
    }


    const existingMember = await ProjectMember.findOne({ project: projectId, user: invitedUser._id });
    if (existingMember) {
        throw new CustomError('User is already a member of this project.', 409);
    }


    const member = await ProjectMember.create({
        project: projectId,
        user: invitedUser._id,
        role: role,
    });


    await member.populate('user', 'name email avatar');
    await member.populate({
        path: 'project',
        select: 'name description status membersCount owner createdAt updatedAt',
    });


    await deleteCache(getUserProjectsKey(member.user._id));
    await deleteCache(getProjectKey(projectId));
    await deleteCache(getProjectMembersListKey(projectId));

    const io = getIoInstance();
    const projectRoom = `project:${projectId}`;
    io.to(projectRoom).emit('memberJoined', { projectId, member, addedBy: requestorId });

    const targetRoom = member.user._id.toString();
    console.log(`🚀 Emitting 'projectInvitation' to user room: ${targetRoom}`); // DEBUG
    io.to(targetRoom).emit('projectInvitation', { member, project: member.project });

    return customResponse(
        reply,
        201,
        'Member added successfully.',
        { member }
    );
};


const updateMemberRole = async (request, reply) => {
    const projectId = request.params.projectId;
    const memberId = request.params.memberId;
    const { role } = request.body;
    const requestorId = request.user._id;


    await checkProjectAdmin(projectId, requestorId);


    const member = await ProjectMember.findById(memberId);
    if (!member || !member.project.equals(projectId)) {
        throw CustomError.NotFound('Membership record not found.');
    }


    const project = await Project.findById(projectId);
    if (project && project.owner.equals(member.user) && member.role === 'Owner' && role !== 'Owner') {
        throw CustomError.Forbidden('Cannot demote the primary project owner without a full transfer process.');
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


    return customResponse(
        reply,
        200,
        'Member role updated successfully.',
        { member }
    );
};


const removeMember = async (request, reply) => {
    const projectId = request.params.projectId;
    const memberId = request.params.memberId;
    const requestorId = request.user._id;

    await checkProjectAdmin(projectId, requestorId);


    const member = await ProjectMember.findById(memberId);
    if (!member || !member.project.equals(projectId)) {
        throw CustomError.NotFound('Membership record not found.');
    }


    const project = await Project.findById(projectId);
    if (project.owner.equals(member.user) && member.role === 'Owner') {
        throw CustomError.Forbidden('Cannot remove the project owner. Must first transfer ownership.');
    }

    if (member.user.equals(requestorId)) {
        throw CustomError.BadRequest("Use the dedicated 'leave project' route to remove yourself.");
    }

    await member.populate('user', 'name');
    await member.populate('project', 'name');

    await ProjectMember.findByIdAndDelete(memberId);

    const updatedTask = await Task.updateMany(
        {
            project: projectId,
            assignedTo: member.user._id
        },
        { $set: { assignedTo: null } },
        { new: true }
    );

    await deleteCache(getUserProjectsKey(member.user._id));
    await deleteCache(getProjectKey(projectId));
    await deleteCache(getProjectTasksListKey(projectId));
    await deleteCache(getProjectMembersListKey(projectId));

    const io = getIoInstance();
    const projectRoom = `project:${projectId}`;

    io.to(projectRoom).emit('memberLeft', { projectId, member, removedBy: requestorId });

    // Also emit to the specific user's room
    const targetRoom = member.user._id.toString();
    console.log(`🚀 Emitting 'memberRemoved' to user room: ${targetRoom}`);
    io.to(targetRoom).emit('memberRemoved', { member, project: member.project });

    return customResponse(
        reply,
        204,
        'Member removed successfully.',
        null
    );
};

export {
    getProjectMembers,
    addMember,
    updateMemberRole,
    removeMember,
};