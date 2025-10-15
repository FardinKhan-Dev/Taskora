import Task from '../models/TaskModel.js';
import dayjs from 'dayjs';


const getTaskAnalytics = async (matchFilter) => {
    const startOfWeek = dayjs().startOf('week').toDate();
    const endOfWeek = dayjs().endOf('week').toDate();
    
    
    const pipeline = [
        // Filter tasks by owner or project
        { $match: matchFilter },
        
        // Group and calculate summary metrics
        {
            $group: {
                _id: null,
                totalTasks: { $sum: 1 },
                
                // Group by Status
                tasksByStatus: { 
                    $push: { 
                        status: '$status', 
                        count: 1 
                    } 
                },
                
                // Group by Priority
                tasksByPriority: { 
                    $push: { 
                        priority: '$priority', 
                        count: 1 
                    } 
                },

                // Count tasks due this week
                dueThisWeek: {
                    $sum: {
                        $cond: [
                            { 
                                $and: [
                                    { $gte: ["$dueDate", startOfWeek] },
                                    { $lte: ["$dueDate", endOfWeek] }
                                ]
                            },
                            1, 0
                        ]
                    }
                },
            }
        },
        
        // Project and clean up data for the final output
        {
            $project: {
                _id: 0,
                totalTasks: '$totalTasks',
                
                // Re-group status counts
                statusSummary: {
                    $reduce: {
                        input: "$tasksByStatus",
                        initialValue: {},
                        in: {
                            $mergeObjects: [
                                "$$value",
                                { $arrayToObject: [ [ [ "$$this.status", "$$this.count" ] ] ] }
                            ]
                        }
                    }
                },
                
                // Re-group priority counts
                prioritySummary: {
                    $reduce: {
                        input: "$tasksByPriority",
                        initialValue: {},
                        in: {
                            $mergeObjects: [
                                "$$value",
                                { $arrayToObject: [ [ [ "$$this.priority", "$$this.count" ] ] ] }
                            ]
                        }
                    }
                },
                dueThisWeek: '$dueThisWeek',
                completionRate: {
                    $cond: [
                        { $eq: ["$totalTasks", 0] },
                        0,
                        { 
                            $multiply: [
                                { $divide: [ { $ifNull: ["$statusSummary.Done", 0] }, "$totalTasks" ] },
                                100
                            ]
                        }
                    ]
                }
            }
        }
    ];

    const result = await Task.aggregate(pipeline);
    
    // Return the first (and only) result, or a default empty object
    return result.length > 0 ? result[0] : { 
        totalTasks: 0, 
        statusSummary: {}, 
        prioritySummary: {}, 
        dueThisWeek: 0, 
        completionRate: 0 
    };
};

export default getTaskAnalytics;