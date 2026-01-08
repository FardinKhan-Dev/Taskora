import { connection } from "../config/redis.js";

const DEFAULT_EXPIRY_SECONDS = 3600;

const getUserKey = (userId) => `user:${userId.toString()}`;
const getProjectKey = (projectId) => `project:${projectId.toString()}`;
const getProjectTasksKey = (projectId) => `projectTasks:${projectId.toString()}`;
const getTaskKey = (taskId) => `task:${taskId.toString()}`;
const getProjectCommentsKey = (projectId) => `projectComments:${projectId.toString()}`;
const getUserProjectsKey = (userId) => `user:projects:list:${userId.toString()}`;
const getPersonalTasksKey = (userId) => `user:tasks:personal:list:${userId}`;
const getProjectTasksListKey = (projectId) => `project:tasks:list:${projectId.toString()}`;
const getPersonalAnalyticsKey = (userId) => `analytics:personal:${userId.toString()}`;
const getProjectAnalyticsKey = (projectId) => `analytics:project:${projectId.toString()}`
const getProjectMembersListKey = (projectId) => `projectMembersList:${projectId.toString()}`;
const getGlobalTeamListKey = (userId) => `globalTeamList:${userId.toString()}`;


const getCache = async (key, expiration = DEFAULT_EXPIRY_SECONDS) => {
    
    try {
    const data = await connection.get(key);
    if (!data) return null;

    await connection.expire(key, expiration);

    return JSON.parse(data);
  } catch (err) {
    console.error("Redis GET error:", err);
    return null;
  }
};


const setCache = (key, data, expiration = DEFAULT_EXPIRY_SECONDS) => {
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
    getProjectCommentsKey,
    getUserProjectsKey,
    getPersonalTasksKey,
    getProjectTasksListKey,
    getPersonalAnalyticsKey,
    getProjectAnalyticsKey,
    getProjectMembersListKey,
    getGlobalTeamListKey
};