import { connection } from '../config/redis';

const DEFAULT_EXPIRY_SECONDS = 3600;

const getUserKey = (userId: string | object) => `user:${userId.toString()}`;
const getProjectKey = (projectId: string | object) => `project:${projectId.toString()}`;
const getProjectTasksKey = (projectId: string | object) => `projectTasks:${projectId.toString()}`;
const getTaskKey = (taskId: string | object) => `task:${taskId.toString()}`;
const getProjectCommentsKey = (projectId: string | object) => `projectComments:${projectId.toString()}`;
const getUserProjectsKey = (userId: string | object) => `user:projects:list:${userId.toString()}`;
const getPersonalTasksKey = (userId: string | object) => `user:tasks:personal:list:${userId.toString()}`;
const getProjectTasksListKey = (projectId: string | object) => `project:tasks:list:${projectId.toString()}`;
const getPersonalAnalyticsKey = (userId: string | object) => `analytics:personal:${userId.toString()}`;
const getProjectAnalyticsKey = (projectId: string | object) => `analytics:project:${projectId.toString()}`;
const getProjectMembersListKey = (projectId: string | object) => `projectMembersList:${projectId.toString()}`;
const getGlobalTeamListKey = (userId: string | object) => `globalTeamList:${userId.toString()}`;

const getCache = async (key: string, expiration = DEFAULT_EXPIRY_SECONDS): Promise<any | null> => {
  try {
    const data = await connection.get(key);
    if (!data) return null;

    await connection.expire(key, expiration);

    return JSON.parse(data);
  } catch (err) {
    console.error('Redis GET error:', err);
    return null;
  }
};

const setCache = (key: string, data: any, expiration = DEFAULT_EXPIRY_SECONDS) => {
  return connection.set(key, JSON.stringify(data), 'EX', expiration);
};

const deleteCache = (key: string) => {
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
  getGlobalTeamListKey,
};
