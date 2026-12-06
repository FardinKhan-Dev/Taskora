import Task from '../models/TaskModel';
import ProjectMember from '../models/ProjectMemberModel';
import { getIoInstance } from '../plugins/socketio.plugin';
import CustomError from '../utils/customError';
import customResponse from '../utils/customResponse';
import { scheduleTaskReminder, removeTaskReminder } from '../queues/reminderQueue';
import {
  getCache,
  setCache,
  deleteCache,
  getTaskKey,
  getPersonalTasksKey,
  getProjectTasksListKey,
} from '../services/cacheService';
import { addJob, QueueNames } from '../queues/queue';
import { generateSubtasksForTask } from '../services/aiService';
import dayjs from 'dayjs';
import mongoose from 'mongoose';
import type { FastifyRequest, FastifyReply } from 'fastify';

const personalTaskFilter = (userId: string | mongoose.Types.ObjectId) => ({
  owner: userId,
  project: null,
});

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const checkProjectMembership = async (
  projectId: string | mongoose.Types.ObjectId,
  userId: string | mongoose.Types.ObjectId
) => {
  const member = await ProjectMember.findOne({ project: projectId, user: userId });
  if (!member) {
    throw CustomError.Forbidden('Access denied. You are not a member of this project.');
  }
  return member;
};

const getBaseTaskFilter = async (
  projectId: string | undefined,
  userId: string | mongoose.Types.ObjectId
) => {
  if (projectId) {
    await checkProjectMembership(projectId, userId);
    return { project: projectId };
  } else {
    return personalTaskFilter(userId);
  }
};

export const getAllTasks = async (request: FastifyRequest, reply: FastifyReply) => {
  const userId = request.user._id;
  const {
    projectId,
    status,
    priority,
    sort,
    search,
    page = '1',
    limit = String(DEFAULT_LIMIT),
  } = (request.query as {
    projectId?: string;
    status?: string;
    priority?: string;
    sort?: string;
    search?: string;
    page?: string;
    limit?: string;
  }) || {};

  const parsedLimit = Math.min(parseInt(String(limit), 10) || DEFAULT_LIMIT, MAX_LIMIT);
  const parsedSkip = (Math.max(parseInt(String(page), 10) || 1, 1) - 1) * parsedLimit;

  const baseFilter = await getBaseTaskFilter(projectId, userId);

  const filter: Record<string, unknown> = { ...baseFilter };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  let cacheKey: string | null = null;
  const isUnfilteredRequest = !status && !priority && !sort && !search;
  const isFirstPage = parsedSkip === 0;
  const totalCount = await Task.countDocuments(filter);

  if (isUnfilteredRequest && isFirstPage) {
    if (projectId) {
      cacheKey = getProjectTasksListKey(projectId);
    } else {
      cacheKey = getPersonalTasksKey(userId);
    }

    const cachedTasks = await getCache<unknown[]>(cacheKey);

    if (cachedTasks) {
      return customResponse(
        reply,
        200,
        `${cachedTasks.length} tasks retrieved from cache.`,
        {
          tasks: cachedTasks,
          pagination: { total: totalCount, page: 1, limit: parsedLimit },
        }
      );
    }
  }

  const sortOptions: Record<string, 1 | -1> = {};
  if (sort === 'dueDate') sortOptions.dueDate = 1;
  else if (sort === '-dueDate') sortOptions.dueDate = -1;
  else sortOptions.createdAt = -1;

  const tasks = await Task.find(filter)
    .sort(sortOptions)
    .populate('assignedTo', 'name avatar')
    .populate('owner', 'name avatar')
    .skip(parsedSkip)
    .limit(parsedLimit);

  if (cacheKey && isFirstPage) {
    await setCache(
      cacheKey,
      tasks.map((t) => t.toJSON())
    );
  }

  return customResponse(
    reply,
    200,
    `${tasks.length} tasks retrieved.`,
    {
      tasks,
      pagination: {
        total: totalCount,
        page: parseInt(page, 10) || 1,
        limit: parsedLimit,
        pages: Math.ceil(totalCount / parsedLimit),
      },
    }
  );
};

export const getUniquePersonalCategories = async (
  request: FastifyRequest,
  reply: FastifyReply
) => {
  const userId = request.user._id;
  const filter = personalTaskFilter(userId);

  const categories = await Task.distinct('category', filter).then((results) =>
    results.filter((cat) => cat && cat.trim() !== '')
  );

  return customResponse(
    reply,
    200,
    `${categories.length} unique categories retrieved.`,
    { categories }
  );
};

export const getTask = async (request: FastifyRequest, reply: FastifyReply) => {
  const taskId = (request.params as { id: string }).id;
  const cacheKey = getTaskKey(taskId);

  const cachedTask = await getCache(cacheKey);
  if (cachedTask) {
    return customResponse(reply, 200, 'Task retrieved from cache.', { task: cachedTask });
  }

  const task = await Task.findById(taskId)
    .populate('assignedTo', 'name avatar')
    .populate('owner', 'name avatar');

  if (!task) {
    throw CustomError.NotFound('Task not found.');
  }

  await setCache(cacheKey, task.toJSON());

  return customResponse(reply, 200, 'Task retrieved.', { task });
};

export const createTask = async (request: FastifyRequest, reply: FastifyReply) => {
  const { projectId } = (request.params as { projectId?: string }) || {};
  const userId = request.user._id;
  const { assignedTo, ...taskData } =
    (request.body as Record<string, unknown> & { assignedTo?: string }) || {};

  const newTaskData: Record<string, unknown> = {
    ...taskData,
    owner: userId,
  };

  if (projectId) {
    await checkProjectMembership(projectId, userId);
    newTaskData.project = projectId;

    if (assignedTo && mongoose.isValidObjectId(assignedTo)) {
      const assignedMember = await ProjectMember.findOne({ project: projectId, user: assignedTo });
      if (!assignedMember) {
        throw CustomError.BadRequest('Cannot assign task to a user who is not a project member.');
      }
      newTaskData.assignedTo = assignedTo;
    } else {
      newTaskData.assignedTo = userId;
    }
  } else {
    newTaskData.project = null;
    newTaskData.assignedTo = null;
  }

  const task = await Task.create(newTaskData);
  await task.populate('assignedTo', 'name');

  if (task.project) {
    await deleteCache(getProjectTasksListKey(task.project));
  } else {
    await deleteCache(getPersonalTasksKey(task.owner));
  }

  await addJob(QueueNames.AI, 'analyzeTask', {
    taskId: task._id.toString(),
    title: task.title,
    description: task.description,
  });

  const io = getIoInstance();
  if (task.project) {
    const projectRoom = `project:${task.project.toString()}`;
    io.to(projectRoom).emit('newTask', task.toObject());
  }

  return customResponse(
    reply,
    201,
    'Task created successfully. AI analysis is running in the background.',
    { task }
  );
};

export const updateTask = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id: taskId } = (request.params as { id: string }) || {};
  const { assignedTo, ...update } =
    (request.body as Record<string, unknown> & { assignedTo?: string }) || {};

  const task = request.task;

  const updatedData: Record<string, unknown> = {
    ...update,
  };

  if (task.project && assignedTo) {
    if (mongoose.isValidObjectId(assignedTo)) {
      const newAssignee = await ProjectMember.findOne({
        project: task.project,
        user: assignedTo,
      });
      if (!newAssignee) {
        throw CustomError.BadRequest('Cannot assign task to a non-member.');
      }
      updatedData.assignedTo = assignedTo;
    }
  }

  const updatedTask = await Task.findByIdAndUpdate(taskId, updatedData, {
    new: true,
    runValidators: true,
  });

  if (!updatedTask) {
    throw CustomError.NotFound('Task not found.');
  }

  const taskCacheKey = getTaskKey(taskId);
  await deleteCache(taskCacheKey);

  if (updatedTask.project) {
    await deleteCache(getProjectTasksListKey(updatedTask.project));
  } else {
    await deleteCache(getPersonalTasksKey(updatedTask.owner));
  }

  const io = getIoInstance();
  if (updatedTask.project) {
    const projectRoom = `project:${updatedTask.project.toString()}`;
    io.to(projectRoom).emit('taskUpdated', updatedTask.toObject());
  }

  return customResponse(reply, 200, 'Task updated successfully.', { task: updatedTask });
};

export const deleteTask = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id: taskId } = (request.params as { id: string }) || {};
  const task = request.task;

  const deletedTask = await Task.findByIdAndDelete(taskId);

  if (deletedTask?.project) {
    await deleteCache(getProjectTasksListKey(deletedTask.project));
  } else if (deletedTask) {
    await deleteCache(getPersonalTasksKey(deletedTask.owner));
  }

  const io = getIoInstance();
  if (task?.project) {
    const projectRoom = `project:${task.project.toString()}`;
    io.to(projectRoom).emit('taskDeleted', task.toObject());
  }

  return customResponse(reply, 204, 'Task deleted successfully.', null);
};

const calculateReminderTime = (offsetString: string) => {
  const parts = offsetString.toLowerCase().split(' ');
  if (parts.length !== 2) return null;

  const [value, unit] = parts;
  const numValue = parseInt(value, 10);

  if (isNaN(numValue) || numValue <= 0) return null;

  const futureTime = dayjs().add(numValue, unit as Parameters<dayjs.Dayjs['add']>[1]);

  return futureTime.toDate();
};

export const setTaskReminder = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id: taskId } = (request.params as { id: string }) || {};
  const { reminderOffset } = (request.body as { reminderOffset: string }) || {};

  const newReminderAt = calculateReminderTime(reminderOffset);
  if (!newReminderAt) {
    throw CustomError.BadRequest('Invalid reminder offset provided.');
  }

  await removeTaskReminder(taskId);

  const updatedTask = await Task.findByIdAndUpdate(
    taskId,
    { reminderAt: newReminderAt },
    { new: true, runValidators: true }
  );

  if (!updatedTask) {
    throw CustomError.NotFound('Task not found.');
  }

  await scheduleTaskReminder(taskId, updatedTask.reminderAt!, {
    taskId: updatedTask._id.toString(),
    taskTitle: updatedTask.title,
    recipientId: updatedTask.owner.toString(),
  });

  await deleteCache(getTaskKey(taskId));

  return customResponse(
    reply,
    200,
    `Reminder set successfully for ${dayjs(updatedTask.reminderAt).format('MMM D, h:mm A')}.`,
    { task: updatedTask }
  );
};

export const cancelTaskReminder = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id: taskId } = (request.params as { id: string }) || {};
  const task = request.task;

  if (!task.reminderAt) {
    return customResponse(reply, 200, 'No active reminder was found to cancel.', { task });
  }

  await removeTaskReminder(taskId);

  const updatedTask = await Task.findByIdAndUpdate(
    taskId,
    { $unset: { reminderAt: 1 } },
    { new: true }
  );

  await deleteCache(getTaskKey(taskId));

  return customResponse(reply, 200, 'Task reminder cancelled successfully.', { task: updatedTask });
};

export const generateSubtasks = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id: taskId } = (request.params as { id: string }) || {};
  const userId = request.user._id;

  const task = await Task.findById(taskId);
  if (!task) throw CustomError.NotFound('Task not found.');

  if (task.owner.toString() !== userId.toString()) {
    if (task.project) {
      await checkProjectMembership(task.project, userId);
    } else {
      throw CustomError.Forbidden('Access denied.');
    }
  }

  const aiResult = await generateSubtasksForTask(task.title, task.description || '');

  const newSubtasks = aiResult.subtasks.map((title: string) => ({
    title,
    isCompleted: false,
  }));

  const updatedTask = await Task.findByIdAndUpdate(
    taskId,
    { $push: { subtasks: { $each: newSubtasks } } },
    { new: true, runValidators: true }
  )
    .populate('assignedTo', 'name avatar')
    .populate('owner', 'name avatar');

  if (!updatedTask) {
    throw CustomError.NotFound('Task not found.');
  }

  await deleteCache(getTaskKey(taskId));
  if (updatedTask.project) {
    await deleteCache(getProjectTasksListKey(updatedTask.project));
  } else {
    await deleteCache(getPersonalTasksKey(updatedTask.owner));
  }

  const io = getIoInstance();
  if (updatedTask.project) {
    const projectRoom = `project:${updatedTask.project.toString()}`;
    io.to(projectRoom).emit('taskUpdated', updatedTask.toObject());
  }

  return customResponse(
    reply,
    200,
    `Generated ${newSubtasks.length} subtasks using AI.`,
    { task: updatedTask }
  );
};

export const updateSubtaskStatus = async (request: FastifyRequest, reply: FastifyReply) => {
  const { id: taskId, subtaskId } = (request.params as { id: string; subtaskId: string }) || {};
  const { completed } = (request.body as { completed: boolean }) || {};
  const userId = request.user._id;

  const task = await Task.findById(taskId);
  if (!task) throw CustomError.NotFound('Task not found.');

  if (task.owner.toString() !== userId.toString()) {
    if (task.project) {
      await checkProjectMembership(task.project, userId);
    } else {
      throw CustomError.Forbidden('Access denied.');
    }
  }

  const subtask = (
    task.subtasks as unknown as { id: (id: string) => { isCompleted: boolean } | null }
  ).id(subtaskId);
  if (!subtask) throw CustomError.NotFound('Subtask not found.');

  subtask.isCompleted = completed;
  await task.save();

  await deleteCache(getTaskKey(taskId));
  if (task.project) {
    await deleteCache(getProjectTasksListKey(task.project));
  } else {
    await deleteCache(getPersonalTasksKey(task.owner));
  }

  const io = getIoInstance();
  if (task.project) {
    const projectRoom = `project:${task.project.toString()}`;
    io.to(projectRoom).emit('taskUpdated', task.toObject());
  }

  return customResponse(reply, 200, 'Subtask updated successfully.', { task });
};
