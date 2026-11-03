import type { FastifyInstance, FastifyPluginCallback } from 'fastify';
import {
  getTask,
  getAllTasks,
  createTask,
  updateTask,
  deleteTask,
  getUniquePersonalCategories,
  setTaskReminder,
  cancelTaskReminder,
  generateSubtasks,
  updateSubtaskStatus,
} from '../controllers/taskController';
import { verifyJWT } from '../middleware/authMiddleware';
import {
  requireOwnership,
  canModifyTask,
  canDeleteTask,
} from '../middleware/authorizationMiddleware';
import {
  createTaskSchema,
  updateTaskSchema,
  getAllTasksSchema,
} from '../utils/schemas/taskSchema';

const taskRoutes: FastifyPluginCallback = (fastify: FastifyInstance, _options, done) => {
  fastify.addHook('preHandler', verifyJWT);

  // Create new task
  fastify.post(
    '/',
    {
      schema: { body: createTaskSchema },
    },
    createTask
  );

  // Get all tasks for the authenticated user
  fastify.get(
    '/alltasks',
    {
      schema: {
        querystring: getAllTasksSchema,
      },
    },
    getAllTasks
  );

  fastify.get('/categories', getUniquePersonalCategories);

  // Get a single task by ID
  fastify.get('/:id', { preHandler: [requireOwnership('task')] }, getTask);

  // Update a task
  fastify.patch(
    '/:id',
    {
      schema: { body: updateTaskSchema },
      preHandler: [requireOwnership('task'), canModifyTask],
    },
    updateTask
  );

  fastify.delete(
    '/:id',
    {
      preHandler: [canDeleteTask],
    },
    deleteTask
  );

  fastify.post(
    '/projects/:projectId/tasks',
    { schema: { body: createTaskSchema } },
    createTask
  );

  fastify.post(
    '/:id/reminder',
    {
      preHandler: [requireOwnership('task')],
    },
    setTaskReminder
  );

  fastify.delete(
    '/:id/reminder',
    {
      preHandler: [requireOwnership('task')],
    },
    cancelTaskReminder
  );

  fastify.post('/generate/:id', generateSubtasks);

  fastify.put(
    '/:id/subtasks/:subtaskId/update',
    {
      preHandler: [requireOwnership('task'), canModifyTask],
    },
    updateSubtaskStatus
  );

  done();
};

export default taskRoutes;
