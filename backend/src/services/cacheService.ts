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

const getCache = async <T = unknown>(key: string, expiration = DEFAULT_EXPIRY_SECONDS): Promise<T | null> => {
  try {
    const data = await connection.get(key);
    if (!data) return null;

    await connection.expire(key, expiration);

    return JSON.parse(data) as T;
  } catch (err) {
    console.error('Redis GET error:', err);
    return null;
  }
};

const setCache = async (key: string, data: unknown, expiration = DEFAULT_EXPIRY_SECONDS) => {
  try {
    return await connection.set(key, JSON.stringify(data), 'EX', expiration);
  } catch (err) {
    console.error('Redis SET error:', err);
    return null;
  }
};

const deleteCache = async (key: string) => {
  try {
    return await connection.del(key);
  } catch (err) {
    console.error('Redis DEL error:', err);
    return 0;
  }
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
