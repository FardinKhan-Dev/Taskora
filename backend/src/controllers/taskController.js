import Task from '../models/TaskModel.js';
import ProjectMember from '../models/ProjectMemberModel.js';
import { getIoInstance } from '../plugins/socketio.plugin.js';
import CustomError from '../utils/customError.js';
import customResponse from '../utils/customResponse.js';
import { scheduleTaskReminder, removeTaskReminder } from '../queues/reminderQueue.js';
import { getCache, setCache, deleteCache, getTaskKey, getPersonalTasksKey, getProjectTasksListKey } from '../services/cacheService.js';
import { addJob, QueueNames } from '../queues/queue.js';
import dayjs from 'dayjs';
import mongoose from 'mongoose';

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

const getBaseTaskFilter = async (projectId, userId) => {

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

    const baseFilter = await getBaseTaskFilter(projectId, userId);

    const filter = { ...baseFilter };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (search) {
        filter.$or = [
            { title: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } },
        ];
    }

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
        // Authorization already handled by middleware
        return customResponse(reply, 200, 'Task retrieved from cache.', { task: cachedTask });
    }


    const task = await Task.findById(taskId)
        .populate('assignedTo', 'name avatar')
        .populate('owner', 'name avatar');

    if (!task) {
        throw CustomError.NotFound('Task not found.');
    }


    // Authorization already handled by middleware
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
        await checkProjectMembership(projectId, userId);
        newTaskData.project = projectId;



        if (new mongoose.Types.ObjectId(assignedTo)) {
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


const updateTask = async (request, reply) => {
    const { id: taskId } = request.params;
    const userId = request.user._id;
    const { assignedTo, ...update } = request.body;

    // Task already fetched and authorized by middleware
    const task = request.task;

    const updatedData = {
        ...update,
    };

    // Validate assignee is a project member if assigning in project task
    if (task.project && assignedTo) {

        if (new mongoose.Types.ObjectId(assignedTo)) {
            const newAssignee = await ProjectMember.findOne({ project: task.project, user: assignedTo });
            if (!newAssignee) {
                throw CustomError.BadRequest('Cannot assign task to a non-member.');
            }
            updatedData.assignedTo = assignedTo;
        }

    }

    const updatedTask = await Task.findByIdAndUpdate(
        taskId,
        updatedData,
        { new: true, runValidators: true }
    );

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


    // Task already fetched and authorized by middleware
    const task = request.task;

    const deletedTask = await Task.findByIdAndDelete(taskId);


    if (deletedTask.project) {
        await deleteCache(getProjectTasksListKey(deletedTask.project));
    } else {
        await deleteCache(getPersonalTasksKey(deletedTask.owner));
    }

    const io = getIoInstance();
    if (task.project) {
        const projectRoom = `project:${task.project.toString()}`;
        io.to(projectRoom).emit('taskDeleted', task.toObject());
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

    // Authorization already handled by middleware
    const task = request.task;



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

    // Authorization already handled by middleware
    const task = request.task;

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
    cancelTaskReminder,
    generateSubtasks,
    updateSubtaskStatus
};

// ... existing code ...

const generateSubtasks = async (request, reply) => {
    const { id: taskId } = request.params;
    const userId = request.user._id;

    // Authorization checks
    const task = await Task.findById(taskId);
    if (!task) throw CustomError.NotFound('Task not found.');

    // Check if user has write access (Owner or Project Member)
    if (task.owner.toString() !== userId.toString()) {
        if (task.project) {
            await checkProjectMembership(task.project, userId);
        } else {
            throw CustomError.Forbidden('Access denied.');
        }
    }

    // Call AI Service
    // Dynamic import to avoid circular dependencies if any, or just standard import at top
    const { generateSubtasksForTask } = await import('../services/aiService.js');

    const aiResult = await generateSubtasksForTask(task.title, task.description);

    // Create subtask objects
    const newSubtasks = aiResult.subtasks.map(title => ({
        title,
        isCompleted: false
    }));

    // Update Task
    const updatedTask = await Task.findByIdAndUpdate(
        taskId,
        { $push: { subtasks: { $each: newSubtasks } } },
        { new: true, runValidators: true }
    )
        .populate('assignedTo', 'name avatar')
        .populate('owner', 'name avatar');

    // Invalidate Cache
    await deleteCache(getTaskKey(taskId));
    if (updatedTask.project) {
        await deleteCache(getProjectTasksListKey(updatedTask.project));
    } else {
        await deleteCache(getPersonalTasksKey(updatedTask.owner));
    }

    // Socket Emit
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

const updateSubtaskStatus = async (request, reply) => {
    const { id: taskId, subtaskId } = request.params;
    const { completed } = request.body;
    const userId = request.user._id;

    const task = await Task.findById(taskId);
    if (!task) throw CustomError.NotFound('Task not found.');

    // Check authorization (Must be owner or project member)
    if (task.owner.toString() !== userId.toString()) {
        if (task.project) {
            await checkProjectMembership(task.project, userId);
        } else {
            throw CustomError.Forbidden('Access denied.');
        }
    }

    const subtask = task.subtasks.id(subtaskId);
    if (!subtask) throw CustomError.NotFound('Subtask not found.');

    subtask.isCompleted = completed;
    await task.save();

    // Invalidate Cache
    await deleteCache(getTaskKey(taskId));
    if (task.project) {
        await deleteCache(getProjectTasksListKey(task.project));
    } else {
        await deleteCache(getPersonalTasksKey(task.owner));
    }

    // Socket Emit
    const io = getIoInstance();
    if (task.project) {
        const projectRoom = `project:${task.project.toString()}`;
        io.to(projectRoom).emit('taskUpdated', task.toObject());
    }

    return customResponse(
        reply,
        200,
        'Subtask updated successfully.',
        { task }
    );
};