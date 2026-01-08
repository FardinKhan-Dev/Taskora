import Comment from '../models/CommentModel.js';
import Project from '../models/ProjectModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import { getIoInstance } from '../plugins/socketio.plugin.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { getCache, setCache, deleteCache, getProjectCommentsKey } from '../services/cacheService.js'; 


const authorizeProjectAccess = async (projectId, userId) => {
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

const getProjectComments = async (request, reply) => {
    const { projectId } = request.params; 
    const userId = request.user._id;
    const cacheKey = getProjectCommentsKey(projectId); 

    await authorizeProjectAccess(projectId, userId);

    const cachedComments = await getCache(cacheKey);
    if (cachedComments) {
        return customResponse(reply, 200, `${cachedComments.length} comments retrieved from cache.`, { comments: cachedComments });
    }

    const comments = await Comment.find({ project: projectId }) 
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
    const { projectId } = request.params; 
    const userId = request.user._id;
    const { content } = request.body;

    const project = await authorizeProjectAccess(projectId, userId); 

    const comment = await Comment.create({ 
        project: projectId,
        user: userId,
        content: content,
    });

    await comment.populate('user', 'name avatar');
    await deleteCache(getProjectCommentsKey(projectId)); 

    const io = getIoInstance();
    const projectRoom = `project:${projectId.toString()}`;
    io.to(projectRoom).emit('comment:created', comment.toObject()); 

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
    const io = getIoInstance();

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


    if (comment.project) { 
        const projectId = comment.project.toString();
        await deleteCache(getProjectCommentsKey(projectId));
        
        const projectRoom = `project:${projectId}`;
        io.to(projectRoom).emit('comment:updated', comment.toObject());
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
    

    return customResponse(
        reply,
        204,
        'Comment deleted successfully.',
        { projectId }
    );
};


export {
    getProjectComments,
    createComment,
    updateComment,
    deleteComment,
};