import Comment from '../models/CommentModel.js';
import Task from '../models/TaskModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { getCache, setCache, getTaskCommentsKey } from '../services/cacheService.js';

const authorizeTaskAccess = async (taskId, userId) => {
    const task = await Task.findById(taskId);
    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }

    if (task.project) {
        const member = await ProjectMember.findOne({ project: task.project, user: userId });
        if (!member) {
            throw CustomError.Forbidden('Access denied. You are not a member of the project containing this task.');
        }
    } else if (!task.owner.equals(userId)) {
        throw CustomError.Forbidden('Access denied. You do not own this personal task.');
    }
    return task;
};



const getTaskComments = async (request, reply) => {
    const { taskId } = request.params;
    const userId = request.user._id;
    const cacheKey = getTaskCommentsKey(taskId);

    await authorizeTaskAccess(taskId, userId);

    const cachedComments = await getCache(cacheKey);
    if (cachedComments) {
        return customResponse(reply, 200, `${cachedComments.length} comments retrieved from cache.`, { comments: cachedComments });
    }

    const comments = await Comment.find({ task: taskId })
        .populate('user', 'name avatar')
        .sort('createdAt');

    await setCache(cacheKey, comments.map(c => c.toJSON()));

    return customResponse(
        reply,
        200,
        `${comments.length} comments retrieved.`,
        { comments }
    );
};


const createComment = async (request, reply) => {
    const { taskId } = request.params;
    const userId = request.user._id;
    const { content } = request.body;


    const task = await authorizeTaskAccess(taskId, userId);


    const comment = await Comment.create({
        task: taskId,
        user: userId,
        content: content,
    });


    await comment.populate('user', 'name avatar');


    await deleteCache(getTaskCommentsKey(taskId));

    const io = request.server.io;
    if (task.project) {
        const projectRoom = `project:${task.project.toString()}`;
        io.to(projectRoom).emit('newComment', { taskId, comment });
    }

    return customResponse(
        reply,
        201,
        'Comment created successfully.',
        { comment }
    );
};


const updateComment = async (request, reply) => {
    const { commentId } = request.params;
    const userId = request.user._id;
    const { content } = request.body;


    const comment = await Comment.findById(commentId);

    if (!comment) {
        throw CustomError.NotFound('Comment not found.');
    }
    if (!comment.user.equals(userId)) {
        throw CustomError.Forbidden('You can only update your own comments.');
    }


    comment.content = content;
    await comment.save({ runValidators: true });

    await comment.populate('user', 'name avatar');

    if (comment) {
        await deleteCache(getTaskCommentsKey(comment.task.toString()));
    }

    const task = await Task.findById(comment.task);
    if (task && task.project) {
    const projectRoom = `project:${task.project.toString()}`;
    io.to(projectRoom).emit('commentUpdated', { taskId: task._id, commentId, comment });
}



    return customResponse(
        reply,
        200,
        'Comment updated successfully.',
        { comment }
    );
};


const deleteComment = async (request, reply) => {
    const { commentId } = request.params;
    const userId = request.user._id;


    const comment = await Comment.findById(commentId);
    if (!comment) {
        throw CustomError.NotFound('Comment not found.');
    }


    let isAuthorized = comment.user.equals(userId);
    const task = await Task.findById(comment.task);

    if (!isAuthorized) {
        if (task && task.project) {
            const member = await ProjectMember.findOne({ project: task.project, user: userId });
            if (member && (member.role === 'Owner' || member.role === 'Admin')) {
                isAuthorized = true;
            }
        }
    }

    if (!isAuthorized) {
        throw CustomError.Forbidden('You are not authorized to delete this comment.');
    }

    await Comment.findByIdAndDelete(commentId);


    if (comment) {
        await deleteCache(getTaskCommentsKey(comment.task.toString()));
    }

    if (task && task.project) {
        const projectRoom = `project:${task.project.toString()}`;
        io.to(projectRoom).emit('commentDeleted', { taskId: task._id, commentId });
    }

    return customResponse(
        reply,
        204,
        'Comment deleted successfully.',
        null
    );
};


export {
    getTaskComments,
    createComment,
    updateComment,
    deleteComment,
};