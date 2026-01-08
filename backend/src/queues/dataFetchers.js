import Task from '../models/TaskModel.js'; 

export const getTasksForPersonalAnalysis = async (userId) => {
    return Task.find({ owner: userId, project: null })
               .sort({ createdAt: -1 })
               .limit(100)
               .select('title description status priority tags createdAt completedAt');
};

export const getTasksForProjectAnalysis = async (userId, projectId) => {
    return Task.find({ owner: userId, project: projectId })
               .sort({ createdAt: -1 })
               .select('title status priority assignedTo tags createdAt completedAt');
};