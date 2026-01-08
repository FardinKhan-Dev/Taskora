import mongoose from 'mongoose';
import Project from '../models/ProjectModel.js';
import Task from '../models/TaskModel.js'
import ProjectMember from '../models/ProjectMemberModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { getIoInstance } from '../plugins/socketio.plugin.js';
import { getCache, setCache, getProjectKey, deleteCache, getProjectTasksKey, getUserProjectsKey } from '../services/cacheService.js';

const checkProjectAdmin = async (projectId, userId) => {
    const member = await ProjectMember.findOne({ project: projectId, user: userId });
    if (!member || (member.role !== 'Owner' && member.role !== 'Admin')) {
        throw CustomError.Forbidden('Access denied. Only project owners and admins can perform this action.');
    }
    return member;
};


const getAllProjects = async (request, reply) => {
    const userId = request.user._id;
    const cacheKey = getUserProjectsKey(userId);
    const cachedProjects = await getCache(cacheKey);
    if (cachedProjects) {
        return customResponse(reply, 200, `${cachedProjects.length} projects retrieved from cache.`, { projects: cachedProjects });
    }


    const memberships = await ProjectMember.find({ user: userId })
        .populate({
            path: 'project',
            select: 'name description createdAt'
        })
        .select('role project status');

    const projectsWithRole = memberships
        .filter(m => m.project)
        .map(m => ({
            ...m.project.toJSON(),
            userRole: m.role,
            _id: m.project._id.toString()
        }));

    const projectIds = projectsWithRole.map(p => p._id);


    const memberCounts = await ProjectMember.aggregate([
        { $match: { project: { $in: projectIds.map(id => new mongoose.Types.ObjectId(id)) } } },
        {
            $group: {
                _id: "$project",
                count: { $sum: 1 }
            }
        }
    ]);

    const projects = projectsWithRole.map(project => {
        const countData = memberCounts.find(mc => mc._id.toString() === project._id);
        return {
            ...project,
            membersCount: countData ? countData.count : 1
        };
    });


    await setCache(cacheKey, projects);

    return customResponse(reply, 200, `${projects.length} projects retrieved.`, { projects });
};


const getProject = async (request, reply) => {
    const projectId = request.params.id;
    const userId = request.user._id;
    const cacheKey = getProjectKey(projectId);

    const cachedData = await getCache(cacheKey);
    if (cachedData) {
        // Authorization already handled by middleware, get member role for response
        const member = request.projectMember || await ProjectMember.findOne({ project: projectId, user: userId });
        return customResponse(reply, 200, 'Project retrieved from cache.', {
            project: { ...cachedData, userRole: member.role }
        });
    }

    const project = await Project.findById(projectId);
    if (!project) {
        throw CustomError.NotFound('Project not found.');
    }

    // Authorization already handled by middleware
    const member = request.projectMember || await ProjectMember.findOne({ project: projectId, user: userId });

    const projectData = { ...project.toJSON(), userRole: member.role };

    await setCache(cacheKey, project.toJSON());

    console.log(projectData);


    return customResponse(
        reply,
        200,
        'Project retrieved.',
        { project: projectData }
    );
};


const createProject = async (request, reply) => {
    const userId = request.user._id;
    const { name, description } = request.body;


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


const updateProject = async (request, reply) => {
    // Project already fetched and authorized by middleware
    const project = request.project;

    const updatedProject = await Project.findByIdAndUpdate(
        project._id,
        request.body,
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

    return customResponse(
        reply,
        200,
        'Project updated successfully.',
        { project: updatedProject }
    );
};


const deleteProject = async (request, reply) => {
    // Project and ownership already verified by middleware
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

    return customResponse(
        reply,
        204,
        'Project deleted successfully.',
        null
    );
};

export {
    getAllProjects,
    getProject,
    createProject,
    updateProject,
    deleteProject,
    checkProjectAdmin
};