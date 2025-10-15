import Project from '../models/ProjectModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { getCache, setCache, getProjectKey, getProjectTasksKey, getUserProjectsKey } from '../services/cacheService.js';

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
            select: 'title description createdAt'
        })
        .select('role project status');


    const projects = memberships
        .filter(m => m.project)
        .map(m => ({
            ...m.project.toJSON(),
            userRole: m.role
        }));

    
    await setCache(cacheKey, projects);

    return customResponse(reply, 200, `${projects.length} projects retrieved.`, { projects });
};


const getProject = async (request, reply) => {
    const projectId = request.params.id;
    const userId = request.user._id;
    const cacheKey = getProjectKey(projectId);

    const cachedData = await getCache(cacheKey);
    if (cachedData) {
        const member = await ProjectMember.findOne({ project: projectId, user: userId });
        if (!member) throw CustomError.Forbidden('You are not a member of this project.');

        return customResponse(reply, 200, 'Project retrieved from cache.', {
            project: { ...cachedData, userRole: member.role }
        });
    }

    const project = await Project.findById(projectId);
    if (!project) {
        throw CustomError.NotFound('Project not found.');
    }

    const projectData = { ...project.toJSON(), userRole: member.role };

    await setCache(cacheKey, project.toJSON());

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

    await deleteCache(getUserProjectsKey(request.user._id));

    return customResponse(
        reply,
        201,
        'Project created successfully.',
        { project: { ...project.toJSON(), userRole: 'Owner' } }
    );
};


const updateProject = async (request, reply) => {
    const projectId = request.params.id;
    const userId = request.user._id;

    await checkProjectAdmin(projectId, userId);

    const project = await Project.findByIdAndUpdate(
        projectId,
        request.body,
        { new: true, runValidators: true }
    );

    if (!project) {
        throw CustomError.NotFound('Project not found.');
    }

    await deleteCache(getProjectKey(projectId));

    const io = request.server.io;
    const projectRoom = `project:${projectId}`;
    io.to(projectRoom).emit('projectUpdated', { projectId, project });

    return customResponse(
        reply,
        200,
        'Project updated successfully.',
        { project }
    );
};


const deleteProject = async (request, reply) => {
    const projectId = request.params.id;
    const userId = request.user._id;


    const member = await ProjectMember.findOne({ project: projectId, user: userId });
    if (!member || member.role !== 'Owner') {
        throw CustomError.Forbidden('Access denied. Only the project owner can delete the project.');
    }

    await ProjectMember.deleteMany({ project: projectId });
    await Task.deleteMany({ project: projectId });
    const project = await Project.findByIdAndDelete(projectId);

    if (!project) {
        throw CustomError.NotFound('Project not found or already deleted.');
    }

    await deleteCache(getProjectKey(projectId));
    await deleteCache(getProjectTasksKey(projectId));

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