import { addJob, QueueNames } from "../queues/queue.js";
import { getCache, getProjectKey, getUserKey, setCache, deleteCache } from '../services/cacheService.js';
import CustomError from "../utils/customError.js";
import User from '../models/UserModel.js';
import Project from '../models/ProjectModel.js';


const getAndCacheAnalytics = async (Model, docId, analyticsField, cacheKey) => {
    const cachedData = await getCache(cacheKey);
    if (cachedData && cachedData[analyticsField]) {
        return cachedData[analyticsField];
    }

   
    const doc = await Model.findById(docId).select(analyticsField);
    if (!doc) {
        throw CustomError.NotFound(`${Model.modelName} not found.`);
    }

    await setCache(cacheKey, doc);

    return doc[analyticsField];
};

const checkProjectMembership = async (projectId, userId) => {
    const member = await ProjectMember.findOne({ 
        project: projectId, 
        user: userId,
    });
    
    if (!member) {
        throw CustomError.Forbidden('Access denied. You are not an active member of this project.');
    }
    return member;
};


export const getPersonalAnalytics = async (request, reply) => {
    const userId = request.user._id;
    const cacheKey = getUserKey(userId);

    const analytics = await getAndCacheAnalytics(User, userId, 'personalAnalytics', cacheKey);
    
    return reply.code(200).send({
        status: 'success',
        data: { analytics },
    });
};


export const getProjectAnalytics = async (request, reply) => {
    const { projectId } = request.params;
    const { userId } = request.user._id

    await checkProjectMembership(projectId, userId)
    
    const cacheKey = getProjectKey(projectId);
    
    const analytics = await getAndCacheAnalytics(Project, projectId, 'projectAnalytics', cacheKey);
    
    return reply.code(200).send({
        status: 'success',
        data: { analytics },
    });
};



export const triggerPersonalAnalysis = async (request, reply) => {
    const userId = request.user._id
    await addJob(
        QueueNames.AI,
        'analyzePersonalTasks',
        { userId: userId.toString() },
        { 
            removeOnComplete: true,
            attempts: 1,
            jobId: `personal_analytics:${userId.toString()}` 
        }
    );

    await deleteCache(getProjectKey(userId));

    return customResponse(reply, 202, 'Personal analytics job successfully queued.');
};

export const triggerProjectAnalysis = async (request, reply) => {
    const { projectId } = request.params;
    addJob(
        QueueNames.AI,
        'analyzeProjectTasks',
        { projectId: projectId.toString() },
        { 
            removeOnComplete: true,
            attempts: 1,
            jobId: `project_analytics:${projectId.toString()}` 
        }
        
    );

    await deleteCache(getProjectKey(projectId));

    return customResponse(reply, 202, 'Project analytics job successfully queued.');
};