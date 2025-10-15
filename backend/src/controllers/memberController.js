import User from '../models/UserModel.js';
import Task from '../models/TaskModel.js';
import Project from '../models/ProjectModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { checkProjectAdmin } from './projectController.js';
import { deleteCache } from '../services/cacheService.js';
import { getUserProjectsKey,  getProjectKey, getProjectMembersListKey } from '../services/cacheService.js';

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

    const members = await ProjectMember.find({ project: projectId})
        .populate('user', 'name email avatar')
        .select('user role status');

    const memberList = members.map(m => ({
        id: m._id,
        user: m.user.toJSON(),
        role: m.role,
    }));

    await setCache(cacheKey, memberList, 3600);

    return customResponse(
        reply,
        200,
        `${memberList.length} members retrieved.`,
        { members: memberList }
    );
};

const addMember = async (request, reply) => {
    const projectId = request.params.projectId;
    const { email, role } = request.body;
    const requestorId = request.user._id;


    await checkProjectAdmin(projectId, requestorId);


    const invitedUser = await User.findOne({ email });
    if (!invitedUser) {
        // In Future, send an invite email here instead of throwing 404
        throw CustomError.NotFound(`User with email ${email} not found.`);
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

    await deleteCache(getProjectKey(projectId));
    await deleteCache(getProjectMembersListKey(projectId));

    const io = request.server.io;
    const projectRoom = `project:${projectId}`;
    io.to(projectRoom).emit('memberJoined', { projectId, member });
    io.to(member.user.toString()).emit('projectInvitation', { projectId }); 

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

    await deleteCache(getUserProjectsKey(memberId));
    await deleteCache(getProjectKey(projectId));
    await deleteCache(getProjectMembersListKey(projectId));

    const io = request.server.io;
    const projectRoom = `project:${projectId}`;
    io.to(projectRoom).emit('memberRoleCahnged', { projectId, member });
    io.to(member.user.toString()).emit('roleChanged', { projectId }); 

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

    await ProjectMember.findByIdAndDelete(memberId);

    await Task.updateMany(
        { 
            project: projectId, 
            assignedTo: memberId 
        },
        { $set: { assignedTo: null } }
    );

    
    await deleteCache(getUserProjectsKey(memberId));
    await deleteCache(getProjectKey(projectId));
    await deleteCache(getProjectTasksListKey(projectId));
    await deleteCache(getProjectMembersListKey(projectId)); 

    const io = request.server.io;
    const projectRoom = `project:${projectId}`;

    io.to(projectRoom).emit('memberLeft', { projectId, userId: memberId });
    io.to(memberId.toString()).emit('memberRemoved', { projectId });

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