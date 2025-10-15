import { z } from 'zod';

export const createProjectSchema = z.object({
    name: z.string().trim().min(3, 'Project name must be at least 3 characters long.'),
    description: z.string().trim().optional(),
});

export const updateProjectSchema = z.object({
    name: z.string().trim().min(3, 'Project name must be at least 3 characters long.').optional(),
    description: z.string().trim().optional(),
}).refine(data => data.name || data.description, {
    message: "At least one field must be provided for project update.",
});


export const addMemberSchema = z.object({
    email: z.string().trim().email('Invalid email address format for member invite.'),
    role: z.enum(['Admin', 'Member', 'Viewer']).optional().default('Member'),
});

export const updateMemberRoleSchema = z.object({
    role: z.enum(['Owner', 'Admin', 'Member', 'Viewer']),
});