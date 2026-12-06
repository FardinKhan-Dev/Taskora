import { addJob, QueueNames } from '../queues/queue';
import {
  getCache,
  getProjectAnalyticsKey,
  getPersonalAnalyticsKey,
  setCache,
  deleteCache,
} from '../services/cacheService';
import customResponse from '../utils/customResponse';
import CustomError from '../utils/customError';
import User from '../models/UserModel';
import Project from '../models/ProjectModel';
import ProjectMember from '../models/ProjectMemberModel';
import type { FastifyRequest, FastifyReply } from 'fastify';

import type { Model as MongooseModel } from 'mongoose';

const getAndCacheAnalytics = async <T>(
  Model: MongooseModel<T>,
  docId: string | object,
  analyticsField: string,
  cacheKey: string
) => {
  const cachedData = await getCache<Record<string, unknown>>(cacheKey);
  if (cachedData && cachedData[analyticsField]) {
    return cachedData[analyticsField];
  }

  const doc = await Model.findById(docId).select(analyticsField);
  if (!doc) {
    throw CustomError.NotFound(`${Model.modelName} not found.`);
  }

  await setCache(cacheKey, doc);

  return (doc as unknown as Record<string, unknown>)[analyticsField];
};

const checkProjectMembership = async (projectId: string, userId: string | object) => {
  const member = await ProjectMember.findOne({
    project: projectId,
    user: userId,
  });

  if (!member) {
    throw CustomError.Forbidden('Access denied. You are not an active member of this project.');
  }
  return member;
};

export const getPersonalAnalytics = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const cacheKey = getPersonalAnalyticsKey(userId);

  const analytics = await getAndCacheAnalytics(User, userId, 'personalAnalytics', cacheKey);

  return reply.code(200).send({
    status: 'success',
    data: { analytics },
  });
};

export const getProjectAnalytics = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = request.params as { projectId: string };
  const userId = request.user._id;

  await checkProjectMembership(projectId, userId);

  const cacheKey = getProjectAnalyticsKey(projectId);

  const analytics = await getAndCacheAnalytics(Project, projectId, 'projectAnalytics', cacheKey);

  return reply.code(200).send({
    status: 'success',
    data: { analytics },
  });
};

export const triggerPersonalAnalysis = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;

  await addJob(
    QueueNames.AI,
    'analyzePersonalTasks',
    { userId: userId.toString() },
    {
      removeOnComplete: true,
    }
  );

  await deleteCache(getPersonalAnalyticsKey(userId));

  return customResponse(reply, 202, 'Personal analytics job successfully queued.');
};

export const triggerProjectAnalysis = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = request.params as { projectId: string };
  const userId = request.user._id;

  await addJob(
    QueueNames.AI,
    'analyzeProjectTasks',
    {
      userId: userId.toString(),
      projectId: projectId.toString(),
    },
    {
      removeOnComplete: true,
    }
  );

  await deleteCache(getProjectAnalyticsKey(projectId));

  return customResponse(reply, 202, 'Project analytics job successfully queued.');
};
