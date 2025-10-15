import { 
    getTask,
    getAllTasks,
    createTask,
    updateTask,
    deleteTask,
    getUniquePersonalCategories,
    setTaskReminder,
    cancelTaskReminder
} from '../controllers/taskController.js';
import {verifyJWT} from '../middleware/authMiddleware.js';
import { createTaskSchema, updateTaskSchema, getAllTasksSchema } from '../utils/schemas/taskSchema.js';


const taskRoutes = (fastify, _, done) => {
    fastify.addHook('preHandler', verifyJWT);
    fastify.get('/tasks/', {
        schema: {
            querystring: getAllTasksSchema,
        }
    }, getAllTasks);

    fastify.post('/', {config: { rateLimit: { max: 30, timeWindow: '1 minute' } }, schema: { body: createTaskSchema } }, createTask);
    
    fastify.get('/categories', getUniquePersonalCategories);

    
    fastify.get('/:id', getTask);

    fastify.patch('/:id', { schema: { body: updateTaskSchema } }, updateTask);

    fastify.delete('/:id', deleteTask);

    fastify.get('/projects/:projectId/tasks', getAllTasks);

    fastify.post('/projects/:projectId/tasks', { schema: { body: createTaskSchema } }, createTask);

    fastify.post('/:id/reminder', setTaskReminder);

    fastify.delete('/:id/reminder', cancelTaskReminder);

    done();
};

export default taskRoutes;