import Comment from '../models/CommentModel';
import Project from '../models/ProjectModel';
import ProjectMember from '../models/ProjectMemberModel';
import { getIoInstance } from '../plugins/socketio.plugin';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import {
  getCache,
  setCache,
  deleteCache,
  getProjectCommentsKey,
} from '../services/cacheService';
import type { FastifyRequest, FastifyReply } from 'fastify';

const authorizeProjectAccess = async (projectId: string, userId: string | object) => {
  const project = await Project.findById(projectId);
  if (!project) {
    throw CustomError.NotFound('Project not found.');
  }

  const member = await ProjectMember.findOne({ project: projectId, user: userId });
  if (!member) {
    throw CustomError.Forbidden('Access denied. You are not a member of this project.');
  }

  return project;
};

export const getProjectComments = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = request.params as { projectId: string };
  const userId = request.user._id;
  const cacheKey = getProjectCommentsKey(projectId);

  await authorizeProjectAccess(projectId, userId);

  const cachedComments = await getCache<unknown[]>(cacheKey);
  if (cachedComments) {
    return customResponse(
      reply,
      200,
      `${cachedComments.length} comments retrieved from cache.`,
      { comments: cachedComments }
    );
  }

  const comments = await Comment.find({ project: projectId })
    .populate('user', 'name avatar')
    .sort('createdAt');

  await setCache(cacheKey, comments.map((c) => c.toJSON()));

  return customResponse(
    reply,
    200,
    `${comments.length} comments retrieved.`,
    { comments }
  );
};

export const createComment = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = request.params as { projectId: string };
  const userId = request.user._id;
  const { content } = request.body as { content: string };

  await authorizeProjectAccess(projectId, userId);

  const comment = await Comment.create({
    project: projectId,
    user: userId,
    content,
  });

  await comment.populate('user', 'name avatar');
  await deleteCache(getProjectCommentsKey(projectId));

  const io = getIoInstance();
  const projectRoom = `project:${projectId.toString()}`;
  io.to(projectRoom).emit('comment:created', comment.toObject());

  return customResponse(reply, 201, 'Comment created successfully.', { comment });
};

export const updateComment = async (request: FastifyRequest, reply: FastifyReply) => {
  const { commentId } = request.params as { commentId: string };
  const userId = request.user._id;
  const { content } = request.body as { content: string };
  const io = getIoInstance();

  const comment = await Comment.findById(commentId);

  if (!comment) {
    throw CustomError.NotFound('Comment not found.');
  }
  if (!comment.user.equals(userId)) {
    throw CustomError.Forbidden('You can only update your own comments.');
  }

  comment.content = content;
  await comment.save();

  await comment.populate('user', 'name avatar');

  if (comment.project) {
    const projectId = comment.project.toString();
    await deleteCache(getProjectCommentsKey(projectId));

    const projectRoom = `project:${projectId}`;
    io.to(projectRoom).emit('comment:updated', comment.toObject());
  }

  return customResponse(reply, 200, 'Comment updated successfully.', { comment });
};

export const deleteComment = async (request: FastifyRequest, reply: FastifyReply) => {
  const { commentId } = request.params as { commentId: string };
  const userId = request.user._id;

  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw CustomError.NotFound('Comment not found.');
  }

  const projectId = comment.project.toString();
  let isAuthorized = comment.user.equals(userId);

  if (!isAuthorized) {
    const member = await ProjectMember.findOne({ project: projectId, user: userId });
    if (member && (member.role === 'Owner' || member.role === 'Admin')) {
      isAuthorized = true;
    }
  }

  if (!isAuthorized) {
    throw CustomError.Forbidden('You are not authorized to delete this comment.');
  }

  const deletedComment = await Comment.findByIdAndDelete(commentId);

  if (deletedComment) {
    await deleteCache(getProjectCommentsKey(projectId));
  }

  const io = getIoInstance();
  const projectRoom = `project:${projectId}`;
  io.to(projectRoom).emit('comment:deleted', { projectId, commentId, userId });

  return customResponse(reply, 204, 'Comment deleted successfully.', { projectId });
};
