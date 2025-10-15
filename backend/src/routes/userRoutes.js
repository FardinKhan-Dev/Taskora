import { verifyJWT, restrictTo } from '../middleware/authMiddleware.js';
import { getUser, updateUser, uploadAvatar } from '../controllers/userController.js';
import { updateProfileSchema } from '../utils/schemas/userSchema.js';
import customResponse from '../utils/customResponse.js';


const userRoutes = (fastify, _, done) => {
    fastify.addHook('preHandler', verifyJWT);

    fastify.get('/user', getUser);

    // Future routes:/deleteAccount

    fastify.patch('/update-user', {
        schema: {
            body: updateProfileSchema
        }
    }, updateUser);

    fastify.patch('/avatar', uploadAvatar);

    fastify.patch('/changeRole/:userId', {
        preHandler: [restrictTo('Owner')],
    }, async (request, reply) => {
        const { role } = request.body;
        const updatedUser = await User.findByIdAndUpdate(request.params.userId, { role }, { new: true });
        if (!updatedUser) throw CustomError.NotFound('User not found.');
        return customResponse(reply, 200, 'User role updated.', { user: updatedUser });
    });

    done();
};

export default userRoutes;