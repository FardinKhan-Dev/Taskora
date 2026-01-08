import { z } from 'zod';


const subtaskSchema = z.object({
    title: z.string().trim().min(1, 'Subtask title cannot be empty.'),
    isCompleted: z.boolean().optional().default(false),
});

const zPositiveInt = z.string().optional().refine(val => {
    if (!val) return true;
    const num = parseInt(val, 10);
    return !isNaN(num) && num > 0;
}, { message: 'Must be a positive integer.' }).transform(val => val ? parseInt(val, 10) : undefined);


export const getAllTasksSchema = z.object({
    projectId: z.string().optional().describe('Filter by Project ID for project tasks.'),

    status: z.enum(['Todo', 'InProgress', 'Blocked', 'Done'])
        .optional().describe('Filter by task status.'),

    priority: z.enum(['Low', 'Medium', 'High', 'Urgent'])
        .optional().describe('Filter by task priority.'),

    search: z.string().trim().optional().describe('Text search across title and description.'),

    sort: z.enum(['createdAt_asc', 'createdAt_desc', 'priority_desc', 'dueDate_asc'])
        .optional().describe('Sort criteria, e.g., priority_desc.'),

    page: zPositiveInt.describe('The page number for results (starts at 1).'),

    limit: zPositiveInt.refine(val => !val || val <= 100, {
        message: 'Limit cannot exceed 100 tasks per page.'
    }).describe('The number of items per page (max 100).'),
});


export const createTaskSchema = z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters long.'),
    description: z.string().trim().min(10, 'Description must be at least 10 characters long.'),
    status: z.enum(['To Do', 'In Progress', 'Done', 'Review', 'Blocked']).optional(),
    priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
    category: z.string().trim().max(50).optional(),
    dueDate: z.string().min(1, 'Due date is required.'),
    tags: z.preprocess(
        (val) => {
            if (typeof val === 'string') {
                return val
                    .split(',')
                    .map((t) => t.trim())
                    .filter((t) => t.length > 0);
            }
            return val;
        },
        z.array(z.string().trim()).optional()
    ),
    subtasks: z.array(subtaskSchema).optional(),
    assignedTo: z.string().optional().nullable(),
});



export const updateTaskSchema = z.object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters long.').optional(),
    description: z.string().trim().optional(),
    status: z.enum(['To Do', 'In Progress', 'Done', 'Review', 'Blocked']).optional(),
    priority: z.enum(['Low', 'Medium', 'High', 'Urgent']).optional(),
    category: z.string().trim().max(50).optional(),
    dueDate: z.string().min(1, 'Due date is required.'),
    tags: z.preprocess(
        (val) => {
            if (typeof val === 'string') {
                return val
                    .split(',')
                    .map((t) => t.trim())
                    .filter((t) => t.length > 0);
            }
            return val;
        },
        z.array(z.string().trim()).optional()
    ),
    subtasks: z.array(subtaskSchema).optional(),
    assignedTo: z.string().optional().nullable(),
}).refine(data => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update.",
});