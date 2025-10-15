import { 
    getTaskComments,
    createComment,
    updateComment,
    deleteComment,
} from '../controllers/commentController.js';
import {verifyJWT} from '../middleware/authMiddleware.js';
import { createCommentSchema } from '../utils/schemas/commentSchema.js';



const commentRoutes = (fastify, options, done) => {
    fastify.addHook('preHandler', verifyJWT); 

    

    fastify.get('/:taskId/comments', getTaskComments);

    fastify.post('/:taskId/comments', {
        schema: { body: createCommentSchema }
    }, createComment);

    
    fastify.patch('/:commentId', {
        schema: { body: createCommentSchema }
    }, updateComment);

    
    fastify.delete('/:commentId', deleteComment);

    done();
};

export default commentRoutes;