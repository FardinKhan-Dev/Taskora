import { z } from 'zod';

const objectIdSchema = z.string().length(24, "ID must be a 24-character hexadecimal string (ObjectId).");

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
    memberUserId: objectIdSchema,
    role: z.enum(["Admin", "Member", "Viewer"], {
        required_error: "Role is required."
    }).default("Member"),
}).strict();

export const updateMemberRoleSchema = z.object({
    role: z.enum(["Owner", "Admin", "Member", "Viewer"], {
        required_error: "Role is required.",
        invalid_type_error: "Role must be one of Owner, Admin, Member, or Viewer."
    })
}).strict();