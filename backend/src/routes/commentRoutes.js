import { 
    getProjectComments,
    createComment,
    updateComment,
    deleteComment,
} from '../controllers/commentController.js';
import {verifyJWT} from '../middleware/authMiddleware.js';
import { createCommentSchema } from '../utils/schemas/commentSchema.js';



const commentRoutes = (fastify, options, done) => {
    fastify.addHook('preHandler', verifyJWT); 

    

    fastify.get('/:projectId/comments', getProjectComments);

    fastify.post('/:projectId/comment', {
        schema: { body: createCommentSchema }
    }, createComment);

    
    fastify.patch('/:commentId', {
        schema: { body: createCommentSchema }
    }, updateComment);

    
    fastify.delete('/:commentId', deleteComment);

    done();
};

export default commentRoutes;