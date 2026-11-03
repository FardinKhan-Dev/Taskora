import Task from '../models/TaskModel';
import type mongoose from 'mongoose';

export const getTasksForPersonalAnalysis = async (userId: string | mongoose.Types.ObjectId) => {
  return Task.find({ owner: userId, project: null })
    .sort({ createdAt: -1 })
    .limit(100)
    .select('title description status priority tags createdAt completedAt');
};

export const getTasksForProjectAnalysis = async (
  userId: string | mongoose.Types.ObjectId,
  projectId: string | mongoose.Types.ObjectId
) => {
  return Task.find({ owner: userId, project: projectId })
    .sort({ createdAt: -1 })
    .select('title status priority assignedTo tags createdAt completedAt');
};
