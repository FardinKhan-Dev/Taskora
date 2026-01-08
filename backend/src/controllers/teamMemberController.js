import mongoose from 'mongoose';
import User from '../models/UserModel.js';
import Task from '../models/TaskModel.js';
import Project from '../models/ProjectModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import TeamMember from '../models/TeamMemberModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { deleteCache, getCache, setCache, getGlobalTeamListKey, getProjectMembersListKey, getProjectTasksListKey } from '../services/cacheService.js'; 


const getTeamMembers = async (request, reply) => {
    const ownerId = request.user._id;
    const cacheKey = getGlobalTeamListKey(ownerId);

    const cachedMembers = await getCache(cacheKey);
    if (cachedMembers) {
        return customResponse(reply, 200, `${cachedMembers.length} team members retrieved from cache.`, { 
            teamMembers: cachedMembers 
        });
    }

    const teamMembers = await TeamMember.find({ owner: ownerId })
        .populate('member', 'name email avatar')
        .select('member');

    const memberList = teamMembers.map(tm => tm.member.toJSON());

    await setCache(cacheKey, memberList); 

    return customResponse(
        reply,
        200,
        `${memberList.length} team members retrieved.`,
        { teamMembers: memberList }
    );
};

const addTeamMember = async (request, reply) => {
    const ownerId = request.user._id;
    const { email } = request.body;


    const memberUser = await User.findOne({ email });
    if (!memberUser) {
        throw CustomError.NotFound(`User with email ${email} not found. They must register first.`);
    }


    if (memberUser._id.equals(ownerId)) {
        throw CustomError.BadRequest('Cannot add yourself to your global team list.');
    }

    const uniqueIdentifier = `${ownerId.toString()}_${memberUser._id.toString()}`;
    const existingTeamMember = await TeamMember.findOne({ uniqueIdentifier });
    if (existingTeamMember) {
        throw new CustomError('This user is already in your global team list.', 409);
    }

    const newTeamMember = await TeamMember.create({
        owner: ownerId,
        member: memberUser._id,
    });
    
    await newTeamMember.populate('member', 'name email avatar');


    await deleteCache(getGlobalTeamListKey(ownerId)); 

    return customResponse(
        reply, 
        201, 
        'Member added to global team list successfully.', 
        { teamMember: newTeamMember.member.toJSON() }
    );
};

const removeTeamMember = async (request, reply) => {
    const ownerId = request.user._id;
    const { memberId } = request.params;

    const memberObjectId = new mongoose.Types.ObjectId(memberId);

    const teamMemberResult = await TeamMember.findOneAndDelete({
        owner: ownerId,
        member: memberObjectId,
    });

    

    if (!teamMemberResult) {
        throw CustomError.NotFound('Team member not found in your list.');
    }

    
const ownedProjects = await Project.find({ owner: ownerId }).select('_id');
const ownedProjectIds = ownedProjects.map(p => p._id);

    const projectMemberships = await ProjectMember.find({ 
        user: memberObjectId,
        project: { $in: ownedProjectIds }
    });

    const projectIdsToInvalidate = projectMemberships.map(pm => pm.project);


    await ProjectMember.deleteMany({
        user: memberObjectId,
        project: { $in: ownedProjectIds }
    });
    
    await Task.updateMany(
        { 
            project: { $in: projectIdsToInvalidate }, 
            assignedTo: memberObjectId 
        },
        { $set: { assignedTo: null } }
    );
    

    await deleteCache(getGlobalTeamListKey(ownerId));
    
    for (const projectId of projectIdsToInvalidate) {
        await deleteCache(getProjectMembersListKey(projectId));
        await deleteCache(getProjectTasksListKey(projectId));
    }

    return customResponse(reply, 204, 'Team member removed and unassigned from all associated projects successfully.', null);
};

export {
    getTeamMembers,
    addTeamMember,
    removeTeamMember,
};