import Task from '../models/TaskModel';
import dayjs from 'dayjs';
import type { PipelineStage } from 'mongoose';

export interface TaskAnalyticsResult {
  totalTasks: number;
  statusSummary: Record<string, number>;
  prioritySummary: Record<string, number>;
  dueThisWeek: number;
  completionRate: number;
}

const getTaskAnalytics = async (matchFilter: Record<string, unknown>): Promise<TaskAnalyticsResult> => {
  const startOfWeek = dayjs().startOf('week').toDate();
  const endOfWeek = dayjs().endOf('week').toDate();

  const pipeline: PipelineStage[] = [
    { $match: matchFilter },
    {
      $group: {
        _id: null,
        totalTasks: { $sum: 1 },
        tasksByStatus: {
          $push: {
            status: '$status',
            count: 1,
          },
        },
        tasksByPriority: {
          $push: {
            priority: '$priority',
            count: 1,
          },
        },
        dueThisWeek: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gte: ['$dueDate', startOfWeek] },
                  { $lte: ['$dueDate', endOfWeek] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalTasks: '$totalTasks',
        statusSummary: {
          $reduce: {
            input: '$tasksByStatus',
            initialValue: {},
            in: {
              $mergeObjects: [
                '$$value',
                { $arrayToObject: [[['$$this.status', '$$this.count']]] },
              ],
            },
          },
        },
        prioritySummary: {
          $reduce: {
            input: '$tasksByPriority',
            initialValue: {},
            in: {
              $mergeObjects: [
                '$$value',
                { $arrayToObject: [[['$$this.priority', '$$this.count']]] },
              ],
            },
          },
        },
        dueThisWeek: '$dueThisWeek',
        completionRate: {
          $cond: [
            { $eq: ['$totalTasks', 0] },
            0,
            {
              $multiply: [
                { $divide: [{ $ifNull: ['$statusSummary.Done', 0] }, '$totalTasks'] },
                100,
              ],
            },
          ],
        },
      },
    },
  ];

  const result = await Task.aggregate(pipeline);

  return result.length > 0
    ? result[0]
    : {
        totalTasks: 0,
        statusSummary: {},
        prioritySummary: {},
        dueThisWeek: 0,
        completionRate: 0,
      };
};

export default getTaskAnalytics;
