import { connection } from "../config/redis.js";



const getUserKey = (userId) => `user:${userId}`;
const getProjectKey = (projectId) => `project:${projectId}`;
const getProjectTasksKey = (projectId) => `projectTasks:${projectId}`;
const getTaskKey = (taskId) => `task:${taskId}`;
const getTaskCommentsKey = (taskId) => `taskComments:${taskId}`;
const getUserProjectsKey = (userId) => `user:projects:list:${userId}`;
const getPersonalTasksKey = (userId) => `user:tasks:personal:list:${userId}`;
const getProjectTasksListKey = (projectId) => `project:tasks:list:${projectId}`;
const getPersonalAnalyticsKey = (userId) => `analytics:personal:${userId}`;
const getProjectAnalyticsKey = (projectId) => `analytics:project:${projectId}`
export const getProjectMembersListKey = (projectId) => `projectMembersList:${projectId}`;


const getCache = async (key) => {
    const data = await connection.get(key);
    if (data) {
        return JSON.parse(data);
    }
    return null;
};


const setCache = (key, data, expiration) => {
    return connection.set(key, JSON.stringify(data), 'EX', expiration);
};


const deleteCache = (key) => {
    return connection.del(key);
};

export {
    getUserKey,
    getCache,
    setCache,
    deleteCache,
    getProjectKey,
    getProjectTasksKey,
    getTaskKey,
    getTaskCommentsKey,
    getUserProjectsKey,
    getPersonalTasksKey,
    getProjectTasksListKey,
    getPersonalAnalyticsKey,
    getProjectAnalyticsKey
};