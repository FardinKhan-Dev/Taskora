import Task from '../models/TaskModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import Comment from '../models/CommentModel.js'
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { scheduleTaskReminder, removeTaskReminder } from '../queues/reminderQueue.js';
import { getCache, setCache, deleteCache, getTaskKey, getPersonalTasksKey, getProjectTasksListKey } from '../services/cacheService.js';
import { addJob, QueueNames } from '../queues/queue.js';
import dayjs from 'dayjs';

const personalTaskFilter = (userId) => ({ owner: userId, project: null });

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;


const checkProjectMembership = async (projectId, userId) => {
    const member = await ProjectMember.findOne({ project: projectId, user: userId });
    if (!member) {
        throw CustomError.Forbidden('Access denied. You are not a member of this project.');
    }
    return member;
};

const getBaseTaskFilter = async (params, userId) => {
    const projectId = params.projectId;

    if (projectId) {
        await checkProjectMembership(projectId, userId);
        return { project: projectId };
    } else {
        return personalTaskFilter(userId);
    }
};

const getAllTasks = async (request, reply) => {
    const userId = request.user._id;
    const { projectId, status, priority, sort, search, page = 1, limit = DEFAULT_LIMIT } = request.query;

    const parsedLimit = Math.min(parseInt(limit, 10) || DEFAULT_LIMIT, MAX_LIMIT);
    const parsedSkip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * parsedLimit;

    const baseFilter = await getBaseTaskFilter(request.params, userId);

    let cacheKey = null;
    const isUnfilteredRequest = !status && !priority && !sort && !search;
    const isFirstPage = parsedSkip === 0;
    const totalCount = await Task.countDocuments(filter);

    if (isUnfilteredRequest && isFirstPage) {
        if (projectId) {
            cacheKey = getProjectTasksListKey(projectId);
        } else {
            cacheKey = getPersonalTasksKey(userId);
        }

        const cachedTasks = await getCache(cacheKey);
        if (cachedTasks) {
            return customResponse(
                reply,
                200,
                `${cachedTasks.length} tasks retrieved from cache.`,
                {
                    tasks: cachedTasks,
                    pagination: { total: totalCount, page: 1, limit: parsedLimit }
                }
            );
        }
    }


    const filter = { ...baseFilter };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (search) {
        filter.$or = [
            { title: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
        ];
    }

    const sortOptions = {};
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
        await setCache(cacheKey, tasks.map(t => t.toJSON()));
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
            }
        }
    );
};

const getUniquePersonalCategories = async (request, reply) => {
    const userId = request.user._id;

    const filter = personalTaskFilter(userId);

    const categories = await Task.distinct('category', filter)
        .then(results => results.filter(cat => cat && cat.trim() !== ''));

    return customResponse(
        reply,
        200,
        `${categories.length} unique categories retrieved.`,
        { categories }
    );
};



const getTask = async (request, reply) => {
    const taskId = request.params.id;
    const userId = request.user._id;
    const cacheKey = getTaskKey(taskId);

    const cachedTask = await getCache(cacheKey)

    if (cachedTask) {
        if (cachedTask.project) {
            await checkProjectMembership(cachedTask.project, userId);
        } else if (!cachedTask.owner.equals(userId)) {
            throw CustomError.Forbidden('Access denied. You do not own this personal task.');
        }

        return customResponse(reply, 200, 'Task retrieved from cache.', { task: cachedTask });
    }


    const task = await Task.findById(taskId)
        .populate('assignedTo', 'name avatar')
        .populate('owner', 'name avatar');

    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }

    if (task.project) {
        await checkProjectMembership(task.project, userId);
    } else if (!task.owner.equals(userId)) {
        throw CustomError.Forbidden('Access denied. You do not own this personal task.');
    }

    await setCache(cacheKey, task.toJSON());

    return customResponse(
        reply,
        200,
        'Task retrieved.',
        { task }
    );
};


const createTask = async (request, reply) => {
    const { projectId } = request.params;
    const userId = request.user._id;
    const { assignedTo, ...taskData } = request.body;

    const newTaskData = {
        ...taskData,
        owner: userId,
    };


    if (projectId) {
        const member = await checkProjectMembership(projectId, userId);
        newTaskData.project = projectId;

        if (assignedTo) {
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
        newTaskData.assignedTo = userId;
    }

    const task = await Task.create(newTaskData);

    if (task.project) {
        await deleteCache(getProjectTasksListKey(task.project.toString()));
    } else {
        await deleteCache(getPersonalTasksKey(task.owner.toString()));
    }

    if (task) {
        await addJob(
            QueueNames.AI,
            'analyzeTask',
            {
                taskId: task._id.toString(),
                title: task.title,
                description: task.description,
            });
    }

    const io = request.server.io;
    if (task.project) {
        const projectRoom = `project:${task.project.toString()}`;
        io.to(projectRoom).emit('newTask', { task });
    }

    return customResponse(
        reply,
        201,
        'Task created successfully. AI analysis is running in the background.',
        { task }
    );
};


const updateTask = async (request, reply) => {
    const { id: taskId } = request.params;
    const userId = request.user._id;
    const update = request.body;

    const task = await Task.findById(taskId);
    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }

    if (task.project) {
        const member = await checkProjectMembership(task.project, userId);
        if (member.role !== 'Owner' && member.role !== 'Admin' && task.assignedTo !== userId) {
            throw CustomError.Forbidden('Access denied. Only project owners, admins and assigie can update tasks.');
        }

        if (update.assignedTo) {
            const newAssignee = await ProjectMember.findOne({ project: task.project, user: update.assignedTo });
            if (!newAssignee) {
                throw CustomError.BadRequest('Cannot assign task to a non-member.');
            }
        }

    } else if (!task.owner.equals(userId)) {
        throw CustomError.Forbidden('Access denied. You do not own this personal task.');
    }


    const updatedTask = await Task.findByIdAndUpdate(
        taskId,
        update,
        { new: true, runValidators: true }
    );

    if (updatedTask.project) {
        await deleteCache(getProjectTasksListKey(updatedTask.project.toString()));
    } else {
        await deleteCache(getPersonalTasksKey(updatedTask.owner.toString()));
    }

    const io = request.server.io;
    if (updatedTask.project) {
        const projectRoom = `project:${updatedTask.project.toString()}`;
        io.to(projectRoom).emit('taskUpdated', { taskId: updatedTask._id, updatedTask });
    }


    return customResponse(
        reply,
        200,
        'Task updated successfully.',
        { task: updatedTask }
    );
};



const deleteTask = async (request, reply) => {
    const { id: taskId } = request.params;
    const userId = request.user._id;


    const task = await Task.findById(taskId);
    if (!task) {
        throw CustomError.NotFound('Task not found or already deleted.');
    }

    if (task.project) {
        const member = await checkProjectMembership(task.project, userId);
        if (member.role !== 'Owner' && member.role !== 'Admin') {
            throw CustomError.Forbidden('Access denied. Only project owners and admins can delete tasks.');
        }
    } else if (!task.owner.equals(userId)) {
        throw CustomError.Forbidden('Access denied. You do not own this personal task.');
    }

    await Comment.deleteMany({ task: taskId });

    const deletedTask = await Task.findByIdAndDelete(taskId);


    if (deletedTask.project) {
        await deleteCache(getProjectTasksListKey(deletedTask.project.toString()));
    } else {
        await deleteCache(getPersonalTasksKey(deletedTask.owner.toString()));
    }

    const io = request.server.io;
    if (task.project) {
        const projectRoom = `project:${task.project.toString()}`;
        io.to(projectRoom).emit('taskDeleted', { taskId });
    }


    return customResponse(
        reply,
        204,
        'Task deleted successfully.',
        null
    );
};


const calculateReminderTime = (offsetString) => {
    const parts = offsetString.toLowerCase().split(' ');
    if (parts.length !== 2) return null;

    const [value, unit] = parts;
    const numValue = parseInt(value, 10);

    if (isNaN(numValue) || numValue <= 0) return null;

    const futureTime = dayjs().add(numValue, unit);

    return futureTime.toDate();
};

const setTaskReminder = async (request, reply) => {
    const { id: taskId } = request.params;
    const userId = request.user._id;
    const { reminderOffset } = request.body;


    const newReminderAt = calculateReminderTime(reminderOffset);
    if (!newReminderAt) {
        throw CustomError.BadRequest('Invalid reminder offset provided.');
    }

    const task = await Task.findById(taskId);
    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }

    if (task.project) {
        await checkProjectMembership(task.project, userId);
    } else if (!task.owner.equals(userId)) {
        throw CustomError.Forbidden('Access denied to set reminder for this task.');
    }



    await removeTaskReminder(taskId);


    const updatedTask = await Task.findByIdAndUpdate(
        taskId,
        { reminderAt: newReminderAt },
        { new: true, runValidators: true }
    );

    await scheduleTaskReminder(taskId, updatedTask.reminderAt);

    await deleteCache(getTaskKey(taskId));

    // 5. Broadcast (Optional: Notify all project members that a reminder was set)

    return customResponse(
        reply,
        200,
        `Reminder set successfully for ${dayjs(updatedTask.reminderAt).format('MMM D, h:mm A')}.`,
        { task: updatedTask }
    );
};

const cancelTaskReminder = async (request, reply) => {
    const { id: taskId } = request.params;
    const userId = request.user._id;

    const task = await Task.findById(taskId);
    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }

    if (task.project) {
        await checkProjectMembership(task.project, userId);
    } else if (!task.owner.equals(userId)) {
        throw CustomError.Forbidden('Access denied to cancel reminder for this task.');
    }

    if (!task.reminderAt) {
        return customResponse(
            reply,
            200,
            'No active reminder was found to cancel.',
            { task }
        );
    }

    await removeTaskReminder(taskId);

    const updatedTask = await Task.findByIdAndUpdate(
        taskId,
        { $unset: { reminderAt: 1 } },
        { new: true }
    );


    await deleteCache(getTaskKey(taskId));

    // 4. Broadcast (Optional: Notify relevant users of the cancellation)

    return customResponse(
        reply,
        200,
        'Task reminder cancelled successfully.',
        { task: updatedTask }
    );
};




export {
    getAllTasks,
    getTask,
    createTask,
    updateTask,
    deleteTask,
    getUniquePersonalCategories,
    setTaskReminder,
    cancelTaskReminder
};